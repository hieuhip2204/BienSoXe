import React, { useEffect, useState } from "react";
import API from "../api";
import "./dashboard.css"; // ⬅️ nhớ import file CSS

export default function Dashboard({ reload }) {
  const [vehicles, setVehicles] = useState([]);
  const [history, setHistory] = useState([]);
//gọi API hiện dữ liệu dưới dạng bảng
 
  const load = async () => {
    const v = await API.get("/vehicles");
    setVehicles(v.data);

    const h = await API.get("/history");
    setHistory(h.data);
  };
   ////tự động load lại dữ liệu khi dữ liệu thay đổi
  useEffect(() => { 
    load(); 
  }, [reload]);

  return (
    <div className="dash-container">
      <h2 className="dash-title">🚗 Xe đang trong bãi</h2>
      <table className="dash-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Biển số</th>
            <th>Giờ vào</th>
          </tr>
        </thead>
        <tbody>
          {vehicles.map(v => (
            <tr key={v.id}>
              <td>{v.id}</td>
              <td>{v.license_plate}</td>
              <td>{new Date(v.checkin_time).toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="dash-title" style={{ marginTop: 30 }}>📜 Lịch sử</h2>
      <table className="dash-table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Biển số</th>
            <th>Checkin</th>
            <th>Checkout</th>
            <th>Fee</th>
          </tr>
        </thead>
        <tbody>
          {history.map(h => (
            <tr key={h.id}>
              <td>{h.id}</td>
              <td>{h.license_plate}</td>
              <td>{h.checkin_time}</td>
              <td>{h.checkout_time}</td>
              <td>{h.total_fee}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
