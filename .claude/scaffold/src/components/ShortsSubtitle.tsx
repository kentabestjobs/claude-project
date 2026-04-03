import React from "react";
import { AbsoluteFill } from "remotion";

interface ShortsSubtitleProps {
  text: string;
}

export const ShortsSubtitle: React.FC<ShortsSubtitleProps> = ({ text }) => {
  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute",
          top: "8%",
          left: 0,
          right: 0,
          background:
            "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.8) 12%, rgba(0,0,0,0.8) 88%, rgba(0,0,0,0) 100%)",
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
