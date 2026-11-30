"""
Build the reVISit config.json from config-template.json and study_trials.csv.

Usage (all three files in the same folder):
    python build_config.py

What it does
- Keeps everything in the template (metadata, uiConfig, baseComponents, consent,
  introduction, profiling) and replaces all trial components (P*, T*).
- Practice trials (side = fixed) are shown first, in fixed order.
- All study trials are shown afterwards in a random order per participant:
    * counterbalance:     two versions (-1 = left/right as in the CSV, -2 = swapped);
                          a latinSquare block with numSamples 1 shows one of them,
                          alternating the version across participants;
    * both_orientations:  both rows are shown to every participant (swapped repeats);
    * fixed:              one component (identical pairs).
- Each component's meta records what is needed for the analysis, including which
  side (A = left, B = right) each CVI prefers in that specific version.
"""

import csv
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
TEMPLATE = HERE / "config-template.json"
TRIALS = HERE / "study_trials.csv"
OUTPUT = HERE / "config.json"

BASE_COMPONENT = "question"
CVIS = ["DB", "DN", "CH", "SL"]
TRIAL_KEY = re.compile(r"^(P\d+|T\d+.*)$")  # names of trial components in the template


def side_of(best_id, left, right):
    """Return 'A' or 'B' for the side showing the dataset a CVI prefers."""
    if not best_id:
        return None
    if best_id == left:
        return "A"
    if best_id == right:
        return "B"
    raise ValueError(f"best id {best_id} is not in the pair {left}-{right}")


def make_component(row, name, left, right, version):
    meta = {
        "trial": row["trial"],
        "component": name,
        "version": version,
        "role": row["role"],
        "pairId": row["pair_id"],
        "idA": left,
        "idB": right,
        "nClusters": int(row["n_clusters"]),
        "cviSplit": row["cvi_split"],
    }
    for cvi in CVIS:
        best = row.get(f"best_{cvi}", "")
        if best:
            meta[f"best{cvi}"] = side_of(best, left, right)
            meta[f"rpd{cvi}"] = float(row[f"rpd_{cvi}"])
    if row.get("e12_perception_rate"):
        meta["e12PerceptionRate"] = float(row["e12_perception_rate"])
    return {
        "baseComponent": BASE_COMPONENT,
        "meta": meta,
        "parameters": {"idA": left, "idB": right},
    }


def main():
    config = json.loads(TEMPLATE.read_text(encoding="utf-8"))
    with TRIALS.open(newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))

    # Remove the leftover Likert infoText from the base component, if present.
    for resp in config["baseComponents"][BASE_COMPONENT].get("response", []):
        if "Likert" in resp.get("infoText", ""):
            del resp["infoText"]
            print("Removed leftover Likert infoText from the base component.")

    # Drop the example trial components from the template, keep everything else.
    components = {k: v for k, v in config["components"].items() if not TRIAL_KEY.match(k)}

    practice, main_block = [], []
    for row in rows:
        trial, side, left, right = row["trial"], row["side"], row["left"], row["right"]

        if row["role"] == "practice":
            components[trial] = make_component(row, trial, left, right, "original")
            practice.append(trial)

        elif side == "counterbalance":
            n1, n2 = f"{trial}-1", f"{trial}-2"
            components[n1] = make_component(row, n1, left, right, "original")
            components[n2] = make_component(row, n2, right, left, "swapped")
            main_block.append({"order": "latinSquare", "numSamples": 1, "components": [n1, n2]})

        elif side == "both_orientations":
            version = "original" if trial.endswith("a") else "swapped"
            components[trial] = make_component(row, trial, left, right, version)
            main_block.append(trial)

        elif side == "fixed":
            components[trial] = make_component(row, trial, left, right, "original")
            main_block.append(trial)

        else:
            raise ValueError(f"Unknown side '{side}' for trial {trial}")

    # Keep the non-trial steps of the template sequence (consent, introduction, profiling).
    intro_steps = [c for c in config["sequence"]["components"]
                   if isinstance(c, str) and not TRIAL_KEY.match(c)]

    config["components"] = components
    config["sequence"] = {
        "order": "fixed",
        "components": intro_steps + practice + [{"order": "random", "components": main_block}],
    }

    OUTPUT.write_text(json.dumps(config, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    n_trials = len(main_block)
    n_both = sum(1 for r in rows if r["side"] == "both_orientations")
    print(f"Wrote {OUTPUT.name}: {len(practice)} practice + {n_trials} study trials per participant "
          f"({n_both} of them are the swapped repeats), {len(components)} components in total.")


if __name__ == "__main__":
    main()
