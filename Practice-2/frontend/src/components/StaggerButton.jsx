import React from 'react';
import './StaggerButton.css';

export default function StaggerButton({ children, className = '', ...props }) {
  const text = typeof children === 'string' ? children : null;

  // Render chars with CSS variable --i for stagger delay
  const renderChars = (str) =>
    String(str).split('').map((char, i) => (
      <span key={i} className="sb-char" style={{ '--i': i }}>
        {char === ' ' ? '\u00A0' : char}
      </span>
    ));

  if (!text) {
    return (
      <button className={`sb-btn ${className}`} {...props}>
        {children}
      </button>
    );
  }

  return (
    <button className={`sb-btn ${className}`} {...props}>
      {/* Visible row at rest — exits UPWARD on hover */}
      <span className="sb-row sb-visible">
        {renderChars(text)}
      </span>
      {/* Hidden row — enters from BELOW on hover */}
      <span className="sb-row sb-hidden" aria-hidden="true">
        {renderChars(text)}
      </span>
    </button>
  );
}
