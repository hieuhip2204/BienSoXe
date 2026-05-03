import React, { useState, useRef, useEffect } from "react";
import "./camera.css";

//Quản lý trạng thái ảnh, preview, loading, đếm ngược và camera.
export default function CameraUpload({ onResult }) {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [useCamera, setUseCamera] = useState(false);
  const [countdown, setCountdown] = useState(7);
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const timeoutRef = useRef(null);
  const intervalRef = useRef(null);

  // Bật/tắt camera và tự động chụp + gửi sau 7 giây
  useEffect(() => {
    if (useCamera) {
      navigator.mediaDevices.getUserMedia({ video: true }).then((stream) => {
        streamRef.current = stream;
        videoRef.current.srcObject = stream;

        videoRef.current.onloadedmetadata = () => {
          videoRef.current.play();
          setCountdown(7);

          intervalRef.current = setInterval(() => {
            setCountdown((prev) => {
              if (prev <= 1) {
                clearInterval(intervalRef.current);
                return 0;
              }
              return prev - 1;
            });
          }, 1000);

          timeoutRef.current = setTimeout(() => {
            captureAndSend();
          }, 7000);
        };
      });
    } else {
      clearTimeout(timeoutRef.current);
      clearInterval(intervalRef.current);
      setCountdown(0);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    }

    return () => {
      clearTimeout(timeoutRef.current);
      clearInterval(intervalRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, [useCamera]);

  // Chụp ảnh và gửi ngay
  const captureAndSend = () => {
    const canvas = document.createElement("canvas");
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext("2d").drawImage(videoRef.current, 0, 0);
    canvas.toBlob((blob) => {
      setFile(blob);
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
      console.log("📸 Đã chụp ảnh tự động");
      send(blob); // gửi ngay sau khi chụp
    }, "image/jpeg");
  };

  // Gửi ảnh về backend
  const send = async (imageBlob = file) => {
    if (!imageBlob) return alert("Không có ảnh để gửi");
    setLoading(true);

    const form = new FormData();
    form.append("image", imageBlob);

    try {
      const res = await fetch("http://localhost:3001/api/check", {
        method: "POST",
        body: form,
      });

      const data = await res.json();
      setLoading(false);
      onResult && onResult(data);
    } catch (e) {
      setLoading(false);
      alert("Lỗi gửi ảnh");
    }
  };

  return (
    <div className="cam-card">
      <h3 className="cam-title">📷 Gửi ảnh từ máy hoặc chụp trực tiếp</h3>

      <label>
        <input
          type="checkbox"
          checked={useCamera}
          onChange={(e) => setUseCamera(e.target.checked)}
        />
        Dùng camera (tự động chụp và gửi sau 7 giây)
      </label>

      {useCamera ? (
        <div className="cam-preview">
          <video ref={videoRef} width="100%" />
          {countdown > 0 && (
            <div className="cam-countdown">⏱️ Chụp sau: {countdown}s</div>
          )}
        </div>
      ) : (
        <input
          type="file"
          accept="image/*"
          className="cam-input"
          onChange={(e) => {
            const selected = e.target.files[0];
            setFile(selected);
            setPreviewUrl(URL.createObjectURL(selected));
          }}
        />
      )}

      {previewUrl && (
        <div className="cam-preview-img">
          <p>🖼️ Ảnh đã chọn/chụp:</p>
          <img
            src={previewUrl}
            alt="preview"
            style={{ width: "100%", borderRadius: 8 }}
          />
        </div>
      )}

      {!useCamera && (
        <button className="cam-btn" onClick={() => send()} disabled={loading}>
          {loading ? "⏳ Đang xử lý..." : "🚀 Gửi ảnh"}
        </button>
      )}
    </div>
  );
}