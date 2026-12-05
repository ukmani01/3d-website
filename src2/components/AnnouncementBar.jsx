import React from 'react';
import { BRAND_INFO } from '../data/products';

export default function AnnouncementBar() {
  const items = BRAND_INFO.announcementItems;

  return (
    <div className="announcement-bar" role="region" aria-label="Maison announcements">
      <div className="announcement-track">
        {[0, 1].map((loopIndex) => (
          <div
            key={loopIndex}
            className="announcement-group"
            aria-hidden={loopIndex === 1}
          >
            {items.map((text, idx) => (
              <span key={`${loopIndex}-${idx}`} className="announcement-item">
                <span>{text}</span>
                <span className="announcement-sep" aria-hidden="true">·</span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
