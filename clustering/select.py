import pandas as pd, numpy as np, json, random
R='/tmp/ClusteringMetricsPerception/'
rng=np.random.default_rng(2026)
M=['davies_bouldin','dunn_index','calinski_harabasz','silhouette']
AB={'davies_bouldin':'DB','dunn_index':'DN','calinski_harabasz':'CH','silhouette':'SL'}
p=pd.read_csv(R+'data/SDPC/pairs.csv').drop_duplicates('id')  # 1000 rows, 879 unique pairs
p['pattern']=p[['best:'+m for m in M]].apply(lambda r:''.join(r),axis=1)
p=p[p.pattern.str.len()==4].copy()
canon=lambda s: s if s[0]=='A' else ''.join('A' if c=='B' else 'B' for c in s)
p['split']=p.pattern.map(canon)
def label(s):
    a=[AB[m] for m,c in zip(M,s) if c=='A'];b=[AB[m] for m,c in zip(M,s) if c=='B']
    return '+'.join(a)+' vs '+'+'.join(b) if b else 'all agree'
p['split_label']=p.split.map(label)
def sides(r):
    a=[r['rpd:'+m] for m in M if r['best:'+m]=='A'];b=[r['rpd:'+m] for m in M if r['best:'+m]=='B']
    return pd.Series({'max_rpd':max(a+b),'contest_rpd':min(max(a),max(b)) if a and b else 0})
p=p.join(p.apply(sides,axis=1))
s72=set(pd.read_csv(R+'data/SDPC-72/pairs.csv').id)
used=set(); rows=[]
# 1. disagreement: 6 per split, 2 per max-RPD tercile, highest contest, cluster balance
for sp,g in p[(p.split!='AAAA')&(p.max_rpd>=10)].groupby('split'):
    g=g.sort_values('max_rpd'); terc=[g.iloc[ix] for ix in np.array_split(np.arange(len(g)),3)]
    cnt={}
    for t in terc:
        t=t.sort_values('contest_rpd',ascending=False)
        pick=[]
        for _,r in t.iterrows():
            if len(pick)==2: break
            if cnt.get(r.n_clusters,0)>=2: continue
            if pick and r.n_clusters==pick[0].n_clusters: continue
            pick.append(r); cnt[r.n_clusters]=cnt.get(r.n_clusters,0)+1
        for _,r in t.iterrows():
            if len(pick)==2: break
            if r.id not in [x.id for x in pick]: pick.append(r)
        for r in pick: rows.append(dict(r,role='disagreement')); used.add(r.id)
# 2. anchors from SDPC-72 stratified by E1.2 perception rate
e12=pd.read_csv(R+'experiments/experiment-1/experiment-1.2/responses-users.csv')
rate=e12.assign(perc=~e12.response.isin(['NONE','BOTH'])).groupby('id').perc.mean()
a=p[p.id.isin(s72)].copy(); a['e12_perception_rate']=a.id.map(rate)
a=a.sort_values('e12_perception_rate')
for t in [a.iloc[ix] for ix in np.array_split(np.arange(len(a)),10)]:
    r=t.iloc[len(t)//2]; rows.append(dict(r,role='anchor_SDPC72')); used.add(r.id)
# 3. attention checks: all agree, all RPDs large, not in SDPC-72
p['min_rpd']=p[['rpd:'+m for m in M]].min(axis=1)
ac=p[(p.split=='AAAA')&(~p.id.isin(s72))].sort_values('min_rpd',ascending=False)
for k in [2,3,4,5]:
    r=ac[ac.n_clusters==k].iloc[0]; rows.append(dict(r,role='attention_check')); used.add(r.id)
sel=pd.DataFrame(rows)
# 4. identical pairs: one dataset per cluster count, from unused pairs
idr=[]
for k in [2,3,4,5]:
    r=p[(p.n_clusters==k)&(~p.id.isin(used))].sample(1,random_state=k).iloc[0]
    idr.append(dict(id=f'{r.idA}-{r.idA}',idA=r.idA,idB=r.idA,n_clusters=k,role='identical',split_label='identical'))
# 5. swapped repeats: 4 disagreement pairs with high max RPD (likely perceived), shown with sides reversed
dis=sel[sel.role=='disagreement'].sort_values('max_rpd',ascending=False)
rep=dis.drop_duplicates('split').head(4)
reps=[dict(r,role='swap_repeat') for _,r in rep.iterrows()]
allr=pd.concat([sel,pd.DataFrame(idr),pd.DataFrame(reps)],ignore_index=True)
allr['trial_key']=[f'T{i+1:02d}' for i in range(len(allr))]
cols=['trial_key','role','id','idA','idB','n_clusters','split_label','pattern']+['best:'+m for m in M]+['rpd:'+m for m in M]+['max_rpd','contest_rpd','e12_perception_rate']
allr=allr[[c for c in cols if c in allr]]
for c in allr.select_dtypes('float'): allr[c]=allr[c].round(2)
allr.to_csv('study_trials.csv',index=False)
# practice: 3 unused pairs (clear agree, mild agree, disagreement)
un=p[~p.id.isin(used)]
prac=pd.concat([un[un.split=='AAAA'].sort_values('min_rpd').iloc[[-1]],
                un[(un.split=='AAAA')&(un.max_rpd.between(8,12))].iloc[[0]],
                un[(un.split!='AAAA')&(un.max_rpd>20)].iloc[[0]]])
prac[['id','idA','idB','n_clusters','split_label']].to_csv('practice_trials.csv',index=False)
# per-participant schedules: shuffled order, random sides, repeats shown on opposite side >=15 trials after original
sched=[]
for u in range(1,21):
    r_=random.Random(1000+u)
    base=allr[allr.role!='swap_repeat']; order=list(base.trial_key); r_.shuffle(order)
    side={k:r_.random()<.5 for k in allr.trial_key}  # True = swap A/B
    for _,rr in allr[allr.role=='swap_repeat'].iterrows():
        orig=allr[(allr.role=='disagreement')&(allr.id==rr.id)].trial_key.iloc[0]
        side[rr.trial_key]=not side[orig]
        pos=order.index(orig); cand=[i for i in range(len(order)+1) if abs(i-pos)>=15]
        order.insert(r_.choice(cand),rr.trial_key)
    for i,k in enumerate(order):
        rr=allr[allr.trial_key==k].iloc[0]
        L,Rr=(rr.idB,rr.idA) if side[k] else (rr.idA,rr.idB)
        sched.append(dict(participant=f'P{u:02d}',position=i+1,trial_key=k,role=rr.role,pair_id=rr.id,left=L,right=Rr,swapped=side[k]))
# per-participant schedules are no longer used: reVISit randomizes order and sides
print(allr.role.value_counts()); print(allr[allr.role=='disagreement'].split_label.value_counts())
print(allr.groupby('role').n_clusters.value_counts().unstack(fill_value=0))
print(allr[allr.role=='disagreement'][['max_rpd','contest_rpd']].describe().round(1))
print(allr[allr.role=='anchor_SDPC72'].e12_perception_rate.round(2).tolist())
print(allr[allr.role=='attention_check'][['rpd:'+m for m in M]].round(0))

# ---- Final trial file for reVISit: explicit left/right, best dataset per CVI ----
P=p.set_index('id'); rows=[]; rep=set(allr[allr.role=='swap_repeat'].id)
main=allr[allr.role!='swap_repeat']
for i,r in prac.reset_index(drop=True).iterrows():
    rows.append(dict(trial=f'P{i+1}',role='practice',pair_id=r.id,left=r.idA,right=r.idB,side='fixed',n_clusters=r.n_clusters,cvi_split=r.split_label))
for _,r in main.iterrows():
    base=dict(role=r.role,pair_id=r.id,n_clusters=r.n_clusters,cvi_split=r.split_label)
    if r.role!='identical':
        q=P.loc[r.id]
        for m in M:
            base['best_'+AB[m]]=r.idA if q['best:'+m]=='A' else r.idB
            base['rpd_'+AB[m]]=round(q['rpd:'+m],2)
        if r.role=='anchor_SDPC72': base['e12_perception_rate']=round(r.e12_perception_rate,2)
    if r.id in rep:
        rows.append(dict(base,trial=r.trial_key+'a',left=r.idA,right=r.idB,side='both_orientations'))
        rows.append(dict(base,trial=r.trial_key+'b',left=r.idB,right=r.idA,side='both_orientations'))
    else:
        rows.append(dict(base,trial=r.trial_key,left=r.idA,right=r.idB,side='fixed' if r.role=='identical' else 'counterbalance'))
o=pd.DataFrame(rows)
cols=['trial','role','pair_id','left','right','side','n_clusters','cvi_split']+[f'{k}_{a}' for k in ['best','rpd'] for a in AB.values()]+['e12_perception_rate']
o[cols].to_csv('study_trials_final.csv',index=False)
