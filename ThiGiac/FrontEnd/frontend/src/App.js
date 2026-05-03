import React, { useState } from "react";
import CameraUpload from "./components/CameraUpload";
import Dashboard from "./components/Dashboard";

function App(){
  const [last, setLast] = useState(null);
  const [reload, setReload] = useState(0);

  const handleResult = (data) => {
    setLast(data);
    setReload(Date.now()); 
  };

  return (
    <div style={{maxWidth:900, margin:"20px auto", fontFamily:"Arial, sans-serif"}}>
      <h1>Parking Management</h1>

      <CameraUpload onResult={handleResult} />

      {last && (
        <div style={{marginTop:12}}>
          KQ: {JSON.stringify(last)}
        </div>
      )}

      <div style={{marginTop:20}}>
        <Dashboard reload={reload} />
      </div>
    </div>
  );
}

export default App;
