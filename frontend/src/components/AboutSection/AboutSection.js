import React from 'react';
import './AboutSection.css';

const AboutSection = () => {
  return (
    <section className="about-section">
      <div className="about-container">
        <h2 className="about-title">
          About Us<span className="title-emoji">✨</span>
        </h2>
        <div className="about-card">
          <p className="about-text">
            "At SteakKhana, we bring the spirit of Uzbek hospitality to every plate. 
            From Tashkent's sizzling kebabs to Samarkand's rich plov — our menu celebrates 
            timeless recipes reimagined for the modern world."
          </p>
        </div>
      </div>
    </section>
  );
};

export default AboutSection;

