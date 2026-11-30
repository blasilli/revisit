import React, { useEffect, useState, useRef } from 'react';

// Folder that contains one PNG per dataset, named <id>.png.
// Adjust the study folder name to match your reVISit public directory.
const IMG_BASE = '../clustering/assets/SDPC/img-png/';

const MIN_WIDTH = 500;
const MAX_WIDTH = 1500;
const DEFAULT_WIDTH = 900;

function Panel({ id, label }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [id]);

  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      {/* Panel label */}
      <div
        style={{
          textAlign: 'center',
          fontSize: 22,
          fontWeight: 600,
          color: '#0f1419',
          marginBottom: 8,
        }}
      >
        {label}
      </div>

      {/* Framed square plot, like the original image pairs */}
      <div
        style={{
          border: '2px solid #000000',
          background: '#ffffff',
          padding: '1.5%',
          aspectRatio: '1 / 1',
          boxSizing: 'border-box',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {failed ? (
          <span style={{ color: '#b00020', fontSize: 14 }}>
            Image not available ({id})
          </span>
        ) : (
          <img
            src={`${IMG_BASE}/${id}.png`}
            alt={`Scatterplot ${label}`}
            draggable={false}
            style={{
              display: 'block',
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              userSelect: 'none',
            }}
            onError={() => setFailed(true)}
          />
        )}
      </div>
    </div>
  );
}

function ClusterPair({ parameters }) {
  const { idA, idB } = parameters;

  // ---- Resizable width (fonts stay fixed) ----
  const [cardWidth, setCardWidth] = useState(() => {
    const viewport = typeof window !== 'undefined' ? window.innerWidth : 1200;
    return Math.max(MIN_WIDTH, Math.min(DEFAULT_WIDTH, viewport - 80));
  });
  const [isResizing, setIsResizing] = useState(false);
  const resizeStateRef = useRef({ startY: 0, startWidth: DEFAULT_WIDTH });

  // Scroll to top whenever the pair changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    }
    const main = document.querySelector('.main');
    if (main) main.style.backgroundColor = '#f5f7fa';
  }, [idA, idB]);

  // Resize logic (bottom-center drag changes the width)
  useEffect(() => {
    if (!isResizing) return undefined;

    function onMouseMove(e) {
      const deltaY = e.clientY - resizeStateRef.current.startY;
      let newWidth = resizeStateRef.current.startWidth + deltaY * 2;

      const viewport = window.innerWidth || 1200;
      const maxWidth = Math.min(viewport - 80, MAX_WIDTH);
      newWidth = Math.max(MIN_WIDTH, Math.min(maxWidth, newWidth));
      setCardWidth(newWidth);
    }

    function onMouseUp() {
      setIsResizing(false);
    }

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [isResizing]);

  const handleResizeMouseDown = (e) => {
    e.preventDefault();
    resizeStateRef.current = { startY: e.clientY, startWidth: cardWidth };
    setIsResizing(true);
  };

  return (
    <div>
      <div
        style={{
          width: '100%',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start',
          paddingTop: 20,
          paddingBottom: 40,
          overflowX: 'hidden',
          fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
        }}
      >
        <div
          style={{
            width: cardWidth,
            background: '#ffffff',
            borderRadius: 16,
            border: '1px solid #e1e8ed',
            boxShadow: '0 2px 4px rgba(0,0,0,0.04)',
            padding: '16px 16px 32px',
            position: 'relative',
            boxSizing: 'border-box',
          }}
        >
          {/* Side by side plots */}
          <div style={{ display: 'flex', gap: 16 }}>
            <Panel id={idA} label="A" />
            <Panel id={idB} label="B" />
          </div>

          {/* Bottom-center resize handle */}
          <div
            onMouseDown={handleResizeMouseDown}
            style={{
              position: 'absolute',
              bottom: 8,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 100,
              height: 8,
              borderRadius: 999,
              border: '1px solid #cfd9de',
              background: '#f5f8fa',
              cursor: 'ns-resize',
              boxShadow: '0 1px 2px rgba(0,0,0,0.12)',
            }}
            title="Drag up/down to resize"
          />
        </div>
      </div>

      {/* Hint */}
      <div
        style={{
          textAlign: 'center',
          fontSize: '0.8em',
          color: '#888888',
          marginTop: -30,
          marginBottom: 20,
        }}
      >
        Drag the handle above up or down to resize the scatterplots
      </div>
    </div>
  );
}

export default ClusterPair;
