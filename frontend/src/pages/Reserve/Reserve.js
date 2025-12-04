import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { reservationsAPI } from '../../services/api';
import './Reserve.css';

const Reserve = () => {
  const navigate = useNavigate();
  const { country } = useApp();
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    date: '',
    timeSlot: '',
    guests: 2,
    notes: ''
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reservationSuccess, setReservationSuccess] = useState(false);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [confirmedReservation, setConfirmedReservation] = useState(null);

  // Fetch available slots when date or country changes
  useEffect(() => {
    if (formData.date && country?.code) {
      const fetchSlots = async () => {
        try {
          const response = await reservationsAPI.getAvailableSlots(formData.date);
          // Backend returns 24h format "HH:MM:SS". We need to map/filter our static 12h list.
          // Or just trust backend? Backend returns "available" ones.
          // Our static list `timeSlots` is in 12h format.
          // Let's convert backend 24h to 12h to match our UI or filter our UI list.
          
          const backendSlots = response.data; // ["10:00:00", ...]
          
          // Helper to convert 24h to 12h "HH:MM AM/PM"
          const to12h = (timeStr) => {
            const [h, m] = timeStr.split(':');
            const hour = parseInt(h, 10);
            const ampm = hour >= 12 ? 'PM' : 'AM';
            const hour12 = hour % 12 || 12;
            return `${hour12}:${m} ${ampm}`;
          };
          
          const available12h = backendSlots.map(to12h);
          setAvailableSlots(available12h);
        } catch (error) {
          console.error("Failed to fetch slots", error);
          // Fallback to all slots if error? Or empty?
          setAvailableSlots(timeSlots);
        }
      };
      fetchSlots();
    } else {
        // Reset if no date
        setAvailableSlots([]); 
    }
  }, [formData.date, country.code]);

  // Available time slots for reservations (Static fallback)
  const timeSlots = [
    '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
    '12:00 PM', '12:30 PM', '1:00 PM', '1:30 PM',
    '2:00 PM', '2:30 PM', '3:00 PM', '3:30 PM',
    '4:00 PM', '4:30 PM', '5:00 PM', '5:30 PM',
    '6:00 PM', '6:30 PM', '7:00 PM', '7:30 PM',
    '8:00 PM', '8:30 PM', '9:00 PM'
  ];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    // Clear error for this field
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    // Full name validation
    if (!formData.fullName.trim()) {
      newErrors.fullName = 'Full name is required';
    } else if (formData.fullName.trim().length < 2) {
      newErrors.fullName = 'Full name must be at least 2 characters';
    }

    // Phone validation
    const regionPhonePrefixes = {
      UZB: '998',
      KAZ: '7',
      USA: '1',
      GEO: '995',
      UKR: '380',
      CHN: '86'
    };
    
    const requiredPrefix = regionPhonePrefixes[country.code] || '\\d+';
    const phoneRegex = new RegExp(`^\\+${requiredPrefix}\\d{8,13}$`);

    if (!formData.phone.trim()) {
      newErrors.phone = 'Phone number is required';
    } else if (!phoneRegex.test(formData.phone.replace(/\s/g, '').replace(/-/g, ''))) {
      newErrors.phone = `Invalid phone for ${country.name || 'selected region'}. Must start with +${requiredPrefix}`;
    }

    // Email validation
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Date validation
    if (!formData.date) {
      newErrors.date = 'Reservation date is required';
    } else {
      const selectedDate = new Date(formData.date);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      if (selectedDate < today) {
        newErrors.date = 'Reservation date cannot be in the past';
      }
    }

    // Time slot validation
    if (!formData.timeSlot) {
      newErrors.timeSlot = 'Please select a time slot';
    }

    // Guests validation
    const guestsNum = parseInt(formData.guests, 10);
    if (!guestsNum || guestsNum < 1) {
      newErrors.guests = 'Number of guests must be at least 1';
    } else if (guestsNum > 20) {
      newErrors.guests = 'For parties larger than 20, please call us directly';
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate form
    const validationErrors = validateForm();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      // Scroll to first error
      const firstErrorField = Object.keys(validationErrors)[0];
      const element = document.querySelector(`[name="${firstErrorField}"]`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        element.focus();
      }
      return;
    }

    setIsSubmitting(true);

    try {
      // Convert 12h time to 24h for backend
      const convertTo24Hour = (timeStr) => {
        const [time, modifier] = timeStr.split(' ');
        let [hours, minutes] = time.split(':');
        if (hours === '12') {
          hours = '00';
        }
        if (modifier === 'PM') {
          hours = parseInt(hours, 10) + 12;
        }
        return `${hours}:${minutes}:00`;
      };

      const reservationData = {
        date: formData.date,
        time: convertTo24Hour(formData.timeSlot),
        party_size: parseInt(formData.guests, 10),
        region_code: country?.code || 'UZB',
        guest_name: formData.fullName,
        guest_email: formData.email,
        guest_phone: formData.phone
      };

      // Call API to create reservation
      const response = await reservationsAPI.create(reservationData);
      setConfirmedReservation(response.data);

      setReservationSuccess(true);

      // Redirect to home after 3 seconds
      setTimeout(() => {
        navigate('/');
      }, 3000);

    } catch (error) {
      console.error('Reservation submission error:', error);
      const msg = error.response?.data?.detail || 'Failed to make reservation. Please try again or call us directly.';
      alert(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const heroStyle = {
    backgroundImage: `linear-gradient(rgba(44, 95, 63, 0.8), rgba(44, 95, 63, 0.8)), url(${process.env.PUBLIC_URL}/assets/main_page_steak.png)`
  };

  if (reservationSuccess) {
    return (
      <div className="reserve-page">
        <div className="reserve-container">
          <div className="reservation-success">
            <div className="success-icon">✓</div>
            <h2>Reservation Confirmed!</h2>
            <p>Thank you for your reservation. We'll send you a confirmation email shortly.</p>
            {confirmedReservation && (
              <div className="confirmation-number">
                <h3>Booking #{confirmedReservation.id}</h3>
              </div>
            )}
            <div className="reservation-details">
              <p><strong>Date:</strong> {formData.date}</p>
              <p><strong>Time:</strong> {formData.timeSlot}</p>
              <p><strong>Guests:</strong> {formData.guests}</p>
            </div>
            <p>Redirecting to home page...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="reserve-page">
      <div className="reserve-hero" style={heroStyle}>
        <h1>Reserve a Table</h1>
        <p>Join us for an unforgettable dining experience</p>
      </div>

      <div className="reserve-container">
        <div className="reserve-content">
          <div className="reservation-form-section">
            <form className="reservation-form" onSubmit={handleSubmit}>
              <div className="form-section">
                <h2>Your Information</h2>
                
                <div className="form-group">
                  <label htmlFor="fullName">Full Name *</label>
                  <input
                    type="text"
                    id="fullName"
                    name="fullName"
                    value={formData.fullName}
                    onChange={handleInputChange}
                    className={errors.fullName ? 'error' : ''}
                    placeholder="John Doe"
                  />
                  {errors.fullName && <span className="error-message">{errors.fullName}</span>}
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="phone">Phone Number *</label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className={errors.phone ? 'error' : ''}
                      placeholder="+998 XX XXX XX XX"
                    />
                    {errors.phone && <span className="error-message">{errors.phone}</span>}
                  </div>

                  <div className="form-group">
                    <label htmlFor="email">Email *</label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className={errors.email ? 'error' : ''}
                      placeholder="your@email.com"
                    />
                    {errors.email && <span className="error-message">{errors.email}</span>}
                  </div>
                </div>
              </div>

              <div className="form-section">
                <h2>Reservation Details</h2>
                
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="date">Date *</label>
                    <input
                      type="date"
                      id="date"
                      name="date"
                      value={formData.date}
                      onChange={handleInputChange}
                      className={errors.date ? 'error' : ''}
                      min={new Date().toISOString().split('T')[0]}
                    />
                    {errors.date && <span className="error-message">{errors.date}</span>}
                  </div>

                  <div className="form-group">
                    <label htmlFor="timeSlot">Time *</label>
                    <select
                      id="timeSlot"
                      name="timeSlot"
                      value={formData.timeSlot}
                      onChange={handleInputChange}
                      className={errors.timeSlot ? 'error' : ''}
                      disabled={!formData.date}
                    >
                      <option value="">{formData.date ? "Select a time" : "Select date first"}</option>
                      {(availableSlots.length > 0 ? availableSlots : timeSlots).map(slot => (
                        <option key={slot} value={slot}>{slot}</option>
                      ))}
                    </select>
                    {errors.timeSlot && <span className="error-message">{errors.timeSlot}</span>}
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="guests">Number of Guests *</label>
                  <input
                    type="number"
                    id="guests"
                    name="guests"
                    value={formData.guests}
                    onChange={handleInputChange}
                    className={errors.guests ? 'error' : ''}
                    min="1"
                    max="20"
                  />
                  {errors.guests && <span className="error-message">{errors.guests}</span>}
                </div>

                <div className="form-group">
                  <label htmlFor="notes">Special Requests (Optional)</label>
                  <textarea
                    id="notes"
                    name="notes"
                    value={formData.notes}
                    onChange={handleInputChange}
                    rows="3"
                    placeholder="Any special requirements or requests?"
                  />
                </div>
              </div>

              <button 
                type="submit" 
                className="submit-reservation-btn"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Processing...' : 'Reserve Table'}
              </button>
            </form>
          </div>

          <div className="reservation-info">
            <h2>Reservation Information</h2>
            <div className="info-content">
              <div className="info-item">
                <span className="info-icon">🕐</span>
                <div>
                  <h3>Operating Hours</h3>
                  <p>Monday - Sunday<br/>10:00 AM - 9:00 PM</p>
                </div>
              </div>

              <div className="info-item">
                <span className="info-icon">📞</span>
                <div>
                  <h3>Contact</h3>
                  <p>+998 (77) 777-77-77<br/>info@steakkhana.com</p>
                </div>
              </div>

              <div className="info-item">
                <span className="info-icon">📍</span>
                <div>
                  <h3>Location</h3>
                  <p>Tashkent City<br/>Uzbekistan</p>
                </div>
              </div>

              <div className="info-item">
                <span className="info-icon">ℹ️</span>
                <div>
                  <h3>Policy</h3>
                  <p>Reservations must be made at least 2 hours in advance. 
                  For large parties (20+), please call us directly.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reserve;

