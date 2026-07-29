import React, { useEffect, useState, useRef } from 'react';
import { useChartDimensions } from './useChartDimensions';
import * as d3 from 'd3';




const intentData = {
  'aesthetic_driven_misrepresentation':{
    "name": "Aesthetic-Driven Misrepresentation",
    "description": "The author prioritizes the visual appeal of the visualizations, giving them precedence over accuracy. These stylistic preferences, such as decorative choices, lead to misinterpretation, despite the author's intention not to mislead."
  },
  'bias_exploitation':{
    "name": "Bias Exploitation",
    "description": "The visualization is crafted to take advantage of known human visual perceptual or cognitive biases in order to push the reader to a particular interpretation. For example, the author may use a truncated axis to amplify perceived trends."
  },
  'claim_supporting_manipulation':{
    "name": "Claim-Supporting Manipulation",
    "description": "The author shapes the visualization and its caption to highlight a desired pattern or hide counter-evidence. The goal is to persuade the reader to adopt a particular perspective, for example, by spreading disinformation about COVID-19."
  },
  'context_distortion':{
    "name": "Context Distortion",
    "description": "The author removes (or hides/omits) relevant context that is essential for accurate interpretation of the visualization (missing labels, explanations, legends). The goal is to persuade the reader towards a particular perspective."
  },
  'deliberate_reader_confusion':{
    "name": "Deliberate Reader Confusion",
    "description": "The author introduces unnecessary complexity, such as ambiguous encodings, to create confusion and make the reader more receptive to the author's narrative."
  },
  'lack_of_visualization_literacy':{
    "name": "Lack of Visualization Literacy",
    "description": "The author is unfamiliar with best practices in visualization and inadvertently introduces misleading elements. For example, the author may choose inappropriate chart types or a design that inadvertently leads to misleading conclusions."
  },
  'selective_reporting':{
    "name": "Selective Reporting",
    "description": "The author reports only partial information, such as reporting partial data, focusing/highlighting on a data subset. The goal is to provide a skewed representation of the information, aiming at persuading the reader towards a particular perspective."
  },
  'space_and_format_constraints':{
    "name": "Space and Format Constraints",
    "description": "Constraints (such as space constraints, image size/format) limit the design or presentation of the visualization. To cope with these constraints, the author may incur information loss, which can lead to misrepresentation."
  },
  'unintentional_context_omission':{
    "name": "Unintentional Context Omission",
    "description": "Accidental omissions of relevant context that are essential for accurate interpretation of the visualization (missing labels, explanations, legends). The misleading purpose is not deliberate."
  }
};




const chartSettings = {
  marginBottom: 40,
  marginLeft: 40,
  marginTop: 15,
  marginRight: 15,
  width: 400,
  height: 400,
};

function Intent({ parameters }) {
  const [ref] = useChartDimensions(chartSettings);

  const {
    intentId,
    imageId,
    imageName,
    imageDescription,
    why
  } = parameters;

  const imgUrl = `../Authorial_Intents/assets/vislies/${imageId}.png`;

  // ---- Image data ----
  const [image, setImage] = useState(null);

  // ---- Resizable width (fonts stay fixed) ----
  const [cardWidth, setCardWidth] = useState(550);
  const [isResizing, setIsResizing] = useState(false);
  const resizeStateRef = useRef({
    startY: 0,
    startWidth: 550,
  });



  // Load image data (JSON)
  /** useEffect(() => {
    d3.json(dataUrl)
      .then((data) => {
        setImage(data);
      })
      .catch(() => {
        setImage(null);
      });
  }, [imageId]); **/

    useEffect(() => {
      setImage(imageId);
  }, [imageId]);

  // Scroll page to top + collapse sections whenever the image changes
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({
        top: 0,
        left: 0,
        behavior: 'smooth',
      });
    }


    // set background
    d3.select('.main').style('background-color', '#f5f7fa');
  }, [imageId]);

  // Resize logic (bottom-center drag → width change)
  useEffect(() => {
    if (!isResizing) return;

    function onMouseMove(e) {
      const deltaY = e.clientY - resizeStateRef.current.startY;

      let newWidth = resizeStateRef.current.startWidth + deltaY * 2;

      const viewport = window.innerWidth || 1200;
      const maxWidth = Math.min(viewport - 80, 1500);
      const minWidth = 400;

      newWidth = Math.max(minWidth, Math.min(maxWidth, newWidth));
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
    resizeStateRef.current = {
      startY: e.clientY,
      startWidth: cardWidth,
    };
    setIsResizing(true);
  };

  return (
    <div ref={ref}>
      <div 
        className='info'
        style={{
          background: '#ffffff',
          padding: '20px 30px',
          borderRadius: 8,
          border: '1px solid #e1e8ed',
          boxShadow: '0 2px 4px rgba(0,0,0,0.04)',
        }}
      >
        <h2 style={{ color: '#820445' }}>{intentData[intentId].name}</h2>
        
        <div 
            style={{
              fontSize: '1.1em',
              textAlign: 'left',
              marginTop: 4,
              paddingTop: 0,
              marginBottom: 10,
            }}
          >
            <h4>Intent Definition:</h4>
            <span
              style={{
                fontStyle: 'italic'
              }}
            >
            {intentData[intentId].description}
            </span>
          </div>
      </div>


      <div
        className='tweet'
        style={{
          width: '100%',
          minHeight: '40vh',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'flex-start',
          paddingTop: 40,
          paddingBottom: 40,
          overflowX: 'hidden',
          fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
        }}
      >
        <div
          style={{
            width: cardWidth,
            background: 'white',
            borderRadius: 16,
            border: '1px solid #e1e8ed',
            boxShadow: '0 2px 4px rgba(0,0,0,0.04)',
            padding: '12px 16px 28px',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            position: 'relative',
            boxSizing: 'border-box',
          }}
        >
          {/* Header */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 15,
            }}
          >
            <h4>Example</h4>
          </div>

          {/* Image description */}
          <div
            style={{
              marginTop: 4,
              marginBottom: 4,
              fontSize: 18,
              lineHeight: 1.5,
              color: '#0f1419',
              whiteSpace: 'pre-wrap',
              wordWrap: 'break-word',
              fontSize: '0.9em',
            }}
          >
            {imageDescription}
          </div>

          {/* Why */}
          <div
            style={{
              marginTop: 4,
              marginBottom: 4,
              fontSize: 18,
              lineHeight: 1.5,
              color: '#0f1419',
              whiteSpace: 'pre-wrap',
              wordWrap: 'break-word',
              fontSize: '0.9em',
            }}
          >
            <b>Why this exemplifies the intent: &nbsp;</b>
            {why}
          </div>


          {/* Tweet image */}
          <div
            style={{
              borderRadius: 16,
              overflow: 'hidden',
              border: '1px solid #cfd9de',
              marginTop: 15,
            }}
          >
            <img
              src={imgUrl}
              alt="Tweet media"
              style={{
                display: 'block',
                width: '100%',
                height: 'auto',
              }}
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>

          {/* Identifier of the tweet */}
          <div
            style={{
              marginTop: 8,
              fontSize: 10,
              fontFamily: 'monospace',
              color: '#536471',
              textAlign: 'center',
            }}
          >
            {imageName} ({imageId})
          </div>

          {/* Bottom-center resize handle */}
          <div
            onMouseDown={handleResizeMouseDown}
            style={{
              position: 'absolute',
              bottom: 6,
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

      {/* Hint move up/down the handle */}
      <div
        style={{
          textAlign: 'center',
          fontSize: '0.8em',
          color: '#888888',
          marginTop: -30,
          marginBottom: 20,
        }}
      >
        Drag up/down the handle above to resize the image
      </div>
    </div>
  );
}

export default Intent;
