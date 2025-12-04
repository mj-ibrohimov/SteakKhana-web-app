import React from 'react';
import './About.css';

const About = () => {
  const heroStyle = {
    backgroundImage: `linear-gradient(rgba(44, 95, 63, 0.8), rgba(44, 95, 63, 0.8)), url(${process.env.PUBLIC_URL}/assets/main_page_steak.png)`
  };

  return (
    <div className="about-page">
      <div className="about-hero" style={heroStyle}>
        <h1>About SteakKhana</h1>
      </div>

      <div className="about-content">
        <section className="about-story">
          <h2>Our Story</h2>
          <p>
            At SteakKhana, we bring the spirit of Uzbek hospitality to every plate. 
            Our journey began with a simple vision: to share the rich culinary heritage 
            of Central Asia with the world, one delicious dish at a time.
          </p>
          <p>
            From Tashkent's sizzling kebabs to Samarkand's rich plov — our menu celebrates 
            timeless recipes reimagined for the modern world. Every ingredient is carefully 
            selected, every dish is crafted with love, and every meal tells a story.
          </p>
        </section>

        <section className="about-values">
          <h2>Our Values</h2>
          <div className="values-grid">
            <div className="value-card">
              <span className="value-icon">🌟</span>
              <h3>Quality</h3>
              <p>We use only the finest ingredients to ensure every dish meets our high standards.</p>
            </div>
            <div className="value-card">
              <span className="value-icon">❤️</span>
              <h3>Authenticity</h3>
              <p>Traditional recipes passed down through generations, prepared with respect for heritage.</p>
            </div>
            <div className="value-card">
              <span className="value-icon">🌍</span>
              <h3>Community</h3>
              <p>Building connections through food, bringing people together from all walks of life.</p>
            </div>
            <div className="value-card">
              <span className="value-icon">🚀</span>
              <h3>Innovation</h3>
              <p>Honoring tradition while embracing modern culinary techniques and presentation.</p>
            </div>
          </div>
        </section>

        <section className="about-team">
          <h2>Meet Our Team</h2>
          <p>
            Our talented chefs and staff are passionate about delivering exceptional dining 
            experiences. With years of experience in both traditional Uzbek cuisine and 
            international culinary arts, our team works tirelessly to ensure every visit 
            to SteakKhana is memorable.
          </p>
        </section>
      </div>
    </div>
  );
};

export default About;

