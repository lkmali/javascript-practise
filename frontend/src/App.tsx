import React, { useState } from "react";

const App: React.FC = () => {
  const [progress, setProgress] = useState<number>(0);

  const uploadFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const form = new FormData();
    form.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        setProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.open("POST", "http://localhost:3000/upload");
    xhr.send(form);
  };

  return (
    <div style={{ padding: 20 }}>
      <h2>TypeScript Streaming POC</h2>

      <input type="file" onChange={uploadFile} />
      <p>Upload Progress: {progress}%</p>

      <button
        onClick={() =>
          fetch("http://localhost:3000/generate-pdf", { method: "POST" })
        }
      >
        Generate PDF (Worker)
      </button>

      <br /><br />

      <a href="http://localhost:3000/download/sample.txt">
        Download File
      </a>
    </div>
  );
};

export default App;
