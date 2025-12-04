import React, { useState, useEffect, useRef } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { analyticsAPI } from '../../services/api';
import { REGION_PRICING } from '../../config/regionPricing';
import './Analytics.css';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

const Analytics = () => {
  const [activeChart, setActiveChart] = useState('region');
  const [salesByRegion, setSalesByRegion] = useState([]);
  const [salesByMonth, setSalesByMonth] = useState([]);
  const [loading, setLoading] = useState(false);
  const chartRef = useRef(null);
  
  // Filters
  const [regionFilter, setRegionFilter] = useState('all');
  const [periodFilter, setPeriodFilter] = useState('2025');

  const getRegionName = (code) => REGION_PRICING[code]?.name || code;

  useEffect(() => {
    fetchAnalytics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChart, regionFilter, periodFilter]);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      if (activeChart === 'region') {
        const response = await analyticsAPI.getSalesByRegion({ period: periodFilter });
        setSalesByRegion(response.data || []);
      } else {
        const response = await analyticsAPI.getSalesByMonth({ region: regionFilter, year: parseInt(periodFilter) || 2025 });
        setSalesByMonth(response.data || []);
      }
    } catch (error) {
      console.error('Error fetching analytics:', error);
      // Fallback to mocks removed as requested
      setSalesByRegion([]);
      setSalesByMonth([]);
    } finally {
      setLoading(false);
    }
  };

  const handleExportCSV = () => {
    const data = activeChart === 'region' ? salesByRegion : salesByMonth;
    const headers = activeChart === 'region' 
      ? ['Region', 'Sales', 'Orders']
      : ['Month', 'Sales', 'Orders'];
    
    let csv = headers.join(',') + '\n';
    data.forEach(row => {
      const values = activeChart === 'region'
        ? [getRegionName(row.region), row.revenue || row.sales, row.orders]
        : [row.month, row.revenue || row.sales, row.orders];
      csv += values.join(',') + '\n';
    });
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sales-report-${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  };

  const handleExportPDF = async () => {
    const input = chartRef.current;
    if (!input) return;

    try {
      const canvas = await html2canvas(input, { 
        scale: 2,
        useCORS: true,
        allowTaint: true,
        scrollY: -window.scrollY,
        windowHeight: input.scrollHeight + 100
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      pdf.setFontSize(20);
      pdf.text(`Sales Report - ${activeChart === 'region' ? 'By Region' : 'By Month'}`, 10, 10);
      pdf.setFontSize(12);
      pdf.text(`Generated on: ${new Date().toLocaleDateString()}`, 10, 20);
      pdf.setFontSize(10);
      pdf.text(`KPIs: Sales: $${totals.sales.toFixed(2)} | Orders: ${totals.orders} | Avg: $${(totals.orders > 0 ? totals.sales/totals.orders : 0).toFixed(2)}`, 10, 26);
      pdf.text(`Subtotal: $${totals.subtotal.toFixed(2)} | VAT: $${totals.vat.toFixed(2)} | Discount: -$${totals.discount.toFixed(2)}`, 10, 31);
      
      
      // If content is too long, we let it spill or create pages.
      // However, since we capture the whole container (chart + table), it might fit or span.
      // If it's very tall, we might need to split. For now, simple addImage is usually ok for this layout.
      // But we must ensure the 'input' captured includes the detailed data table.
      // The 'input' is chartRef which wraps the whole analytics-container.
      // So if the user scrolls, we need to capture full height.
      // html2canvas windowHeight usually handles this, but let's verify table is visible.
      
      if (pdfHeight > pdf.internal.pageSize.getHeight()) {
          // Naive multipage: just scale it down to fit one page for now or let it be cut?
          // Better: add new page. But splitting an image is tricky.
          // Let's just scale to fit height if it's too tall, or just print as is (it will cut off).
          // A better user experience: scale to fit width, and if height > page, add new page.
          
          const pageHeight = pdf.internal.pageSize.getHeight();
          let heightLeft = pdfHeight;
          let position = 30; // start below title
          
          pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
          heightLeft -= pageHeight;

          while (heightLeft >= 0) {
            position = heightLeft - pdfHeight; // negative position to show next part
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', 0, position, pdfWidth, pdfHeight);
            heightLeft -= pageHeight;
          }
      } else {
          pdf.addImage(imgData, 'PNG', 0, 30, pdfWidth, pdfHeight);
      }
      
      pdf.save(`analytics-report-${new Date().toISOString().split('T')[0]}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF');
    }
  };

  const calculateTotals = (data) => {
    return data.reduce((acc, item) => ({
      sales: acc.sales + (item.revenue || item.sales || 0),
      orders: acc.orders + (item.orders || 0),
      subtotal: acc.subtotal + (item.subtotal || 0),
      vat: acc.vat + (item.vat || 0),
      discount: acc.discount + (item.discount || 0)
    }), { sales: 0, orders: 0, subtotal: 0, vat: 0, discount: 0 });
  };

  const currentData = activeChart === 'region' ? salesByRegion : salesByMonth;
  const totals = calculateTotals(currentData);

  return (
    <div className="analytics-page">
      <div className="analytics-container" ref={chartRef}>
        <div className="analytics-header">
          <h1>Sales Analytics & Reports</h1>
        </div>

        <div className="analytics-content">
          {/* Chart Type Selector */}
          <div className="chart-selector">
            <button
              className={`chart-btn ${activeChart === 'region' ? 'active' : ''}`}
              onClick={() => setActiveChart('region')}
            >
              Sales by Region
            </button>
            <button
              className={`chart-btn ${activeChart === 'month' ? 'active' : ''}`}
              onClick={() => setActiveChart('month')}
            >
              Sales by Month
            </button>
          </div>

          {/* Filters and Export */}
          <div className="controls-panel">
            <div className="filters">
              {activeChart === 'region' ? (
                <div className="filter-group">
                  <label>Period:</label>
                  <select 
                    value={periodFilter} 
                    onChange={(e) => setPeriodFilter(e.target.value)}
                  >
                    <option value="2025">2025</option>
                    <option value="2024">2024</option>
                    <option value="all">All Time</option>
                  </select>
                </div>
              ) : (
                <div className="filter-group">
                  <label>Region:</label>
                  <select 
                    value={regionFilter} 
                    onChange={(e) => setRegionFilter(e.target.value)}
                  >
                    <option value="all">All Regions</option>
                    <option value="UZB">Uzbekistan</option>
                    <option value="USA">United States</option>
                    <option value="KAZ">Kazakhstan</option>
                    <option value="GEO">Georgia</option>
                    <option value="UKR">Ukraine</option>
                    <option value="CHN">China</option>
                  </select>
                </div>
              )}
            </div>

            <div className="export-buttons">
              <button className="export-btn csv" onClick={handleExportCSV}>
                Export CSV
              </button>
              <button className="export-btn pdf" onClick={handleExportPDF}>
                Export PDF
              </button>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="summary-cards">
            <div className="summary-card">
              <h3>Total Sales</h3>
              <p className="summary-value">${totals.sales.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</p>
              <div className="summary-breakdown">
                <small>Subtotal: ${totals.subtotal.toLocaleString(undefined, {minimumFractionDigits: 2})}</small>
                <small>VAT: ${totals.vat.toLocaleString(undefined, {minimumFractionDigits: 2})}</small>
                <small>Discount: -${totals.discount.toLocaleString(undefined, {minimumFractionDigits: 2})}</small>
              </div>
            </div>
            <div className="summary-card">
              <h3>Total Orders</h3>
              <p className="summary-value">{totals.orders.toLocaleString()}</p>
            </div>
            <div className="summary-card">
              <h3>Average Order</h3>
              <p className="summary-value">
                ${totals.orders > 0 ? (totals.sales / totals.orders).toFixed(2) : 0}
              </p>
            </div>
          </div>

          {/* Chart */}
          <div className="chart-container">
            {loading ? (
              <div className="loading">Loading chart data...</div>
            ) : (
              <>
                <h2 className="chart-title">
                  {activeChart === 'region' ? 'Sales by Region' : 'Sales by Month'}
                </h2>
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={currentData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey={activeChart === 'region' ? 'region' : 'month'} 
                      tickFormatter={activeChart === 'region' ? getRegionName : undefined}
                      style={{ fontSize: '14px' }}
                    />
                    <YAxis style={{ fontSize: '14px' }} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'white', 
                        border: '2px solid #2C5F3F',
                        borderRadius: '8px'
                      }}
                    />
                    <Legend />
                    <Bar dataKey={currentData[0]?.revenue !== undefined ? "revenue" : "sales"} fill="#2C5F3F" name="Sales ($)" />
                    <Bar dataKey="orders" fill="#7B4B3A" name="Orders" />
                  </BarChart>
                </ResponsiveContainer>
              </>
            )}
          </div>

          {/* Data Table */}
          <div className="data-table-container">
            <h2 className="table-title">Detailed Data</h2>
            <table className="data-table">
              <thead>
                <tr>
                  <th>{activeChart === 'region' ? 'Region' : 'Month'}</th>
                  <th>Sales ($)</th>
                  <th>Orders</th>
                  <th>Avg Order ($)</th>
                </tr>
              </thead>
              <tbody>
                {currentData.map((row, index) => (
                  <tr key={index}>
                    <td>{activeChart === 'region' ? getRegionName(row.region) : row.month}</td>
                    <td>${(row.revenue || row.sales || 0).toLocaleString()}</td>
                    <td>{row.orders.toLocaleString()}</td>
                    <td>${row.orders > 0 ? ((row.revenue || row.sales || 0) / row.orders).toFixed(2) : 0}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td><strong>Total</strong></td>
                  <td><strong>${totals.sales.toLocaleString()}</strong></td>
                  <td><strong>{totals.orders.toLocaleString()}</strong></td>
                  <td><strong>${totals.orders > 0 ? (totals.sales / totals.orders).toFixed(2) : 0}</strong></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
