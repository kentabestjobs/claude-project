import React from "react";
import { AbsoluteFill } from "remotion";

interface CenterSubtitleProps {
  text: string;
}

export const CenterSubtitle: React.FC<CenterSubtitleProps> = ({ text }) => {
  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: 0,
          right: 0,
          transform: "translateY(-50%)",
          background:
            "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.7) 8%, rgba(0,0,0,0.7) 92%, rgba(0,0,0,0) 100%)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          padding: "30px 0",
        }}
      >
        <div
          style={{
            color: "white",
            fontSize: 72,
            fontWeight: 800,
            textAlign: "center",
            lineHeight: 1.4,
            whiteSpace: "pre-line",
            maxWidth: "95%",
          }}
        >
          {text}
        </div>
      </div>
    </AbsoluteFill>
  );
};
