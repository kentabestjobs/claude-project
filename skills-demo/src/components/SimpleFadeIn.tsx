import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";

interface SimpleFadeInProps {
  image: string;
}

export const SimpleFadeIn: React.FC<SimpleFadeInProps> = ({ image }) => {
  const frame = useCurrentFrame();

  const opacity = interpolate(frame, [0, 15], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <Img
      src={staticFile(`generated/${image}`)}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
        opacity,
      }}
    />
  );
};
