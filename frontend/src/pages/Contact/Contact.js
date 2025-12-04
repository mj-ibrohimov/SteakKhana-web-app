import React from 'react';
import './Contact.css';

const Contact = () => {
  return (
    <div className="contact-page">
      <div className="contact-container">
        <h1 className="contact-title">Contact Us</h1>

        <div className="contact-content">
          {/* Contact Information */}
          <div className="contact-info">
            <h2>Get In Touch</h2>
            <p>We'd love to hear from you! Reach out to us with any questions or feedback.</p>

            <div className="info-cards">
              <div className="info-card">
                <span className="info-icon">📞</span>
                <h3>Phone</h3>
                <p>+998 (77) 777-77-77</p>
              </div>

              <div className="info-card">
                <span className="info-icon">📧</span>
                <h3>Email</h3>
                <p>info@steakkhana.com</p>
              </div>

              <div className="info-card">
                <span className="info-icon">📍</span>
                <h3>Address</h3>
                <p>Tashkent City, Uzbekistan</p>
              </div>

              <div className="info-card">
                <span className="info-icon">🕐</span>
                <h3>Hours</h3>
                <p>Mon-Sun: 10:00 AM - 9:00 PM</p>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="contact-form-section">
            <h2>Send Us a Message</h2>
            <form className="contact-form">
              <div className="form-group">
                <label htmlFor="name">Name</label>
                <input type="text" id="name" name="name" required />
              </div>

              <div className="form-group">
                <label htmlFor="email">Email</label>
                <input type="email" id="email" name="email" required />
              </div>

              <div className="form-group">
                <label htmlFor="subject">Subject</label>
                <input type="text" id="subject" name="subject" required />
              </div>

              <div className="form-group">
                <label htmlFor="message">Message</label>
                <textarea id="message" name="message" rows="6" required></textarea>
              </div>

              <button type="submit" className="submit-btn">Send Message</button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;

