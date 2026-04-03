import React from "react";
import { AbsoluteFill } from "remotion";

interface MovieSubtitleProps {
  text: string;
}

export const MovieSubtitle: React.FC<MovieSubtitleProps> = ({ text }) => {
  return (
    <AbsoluteFill
      style={{
        justifyContent: "flex-end",
        alignItems: "center",
        paddingBottom: 80,
      }}
    >
      <div
        style={{
          backgroundColor: "rgba(0, 0, 0, 0.8)",
          color: "white",
          padding: "20px 40px",
          borderRadius: 12,
          fontSize: 42,
          fontWeight: 700,
          textAlign: "center",
          lineHeight: 1.6,
          maxWidth: "90%",
          whiteSpace: "pre-line",
        }}
      >
        {text}
      </div>
    </AbsoluteFill>
  );
};
