import React from "react";
import { HEIGHT, WIDTH } from "./geometry.js";
import "./puzzle-finale.css";

// Points use the poster's native coordinates so they stay anchored when the board resizes.
const water = {
  rain: [
    { x: 121, y: 1444, delay: 90 },
    { x: 348, y: 1578, delay: 290 },
    { x: 439, y: 1683, delay: 510 },
    { x: 112, y: 1870, delay: 740 },
    { x: 907, y: 1716, delay: 630 },
  ],
  grainRain: [
    { x: 98, y: 771, delay: 0 },
    { x: 844, y: 585, delay: 185 },
    { x: 998, y: 973, delay: 370 },
    { x: 139, y: 1850, delay: 410, ripple: true },
    { x: 251, y: 1943, delay: 730, ripple: true },
  ],
};

const fireflies = [
  { x: 208, y: 384, delay: 160 },
  { x: 654, y: 321, delay: 270 },
  { x: 903, y: 643, delay: 80 },
  { x: 436, y: 1110, delay: 300 },
  { x: 423, y: 1480, delay: 380 },
  { x: 565, y: 1533, delay: 120 },
  { x: 243, y: 1734, delay: 440 },
  { x: 817, y: 1814, delay: 200 },
];

export function hasPuzzleFinale(picture) {
  return picture === "minorHeat" || Object.hasOwn(water, picture);
}

export function PuzzleFinale({ picture, image, onFinish }) {
  return (
    <g
      className="puzzle-finale"
      data-puzzle-finale={picture}
      aria-hidden="true"
      pointerEvents="none"
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) onFinish();
      }}
    >
      <image href={image} width={WIDTH} height={HEIGHT} />
      {picture === "minorHeat"
        ? fireflies.map(({ x, y, delay }, index) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <g
                className="finale-firefly"
                style={{
                  animationDelay: `${delay}ms`,
                  "--firefly-drift": index % 2 ? "-42px" : "54px",
                }}
              >
                <circle r="23" fill="#c9ff64" opacity=".13" />
                <circle r="12" fill="#dcff89" opacity=".23" />
                <circle r="5" fill="#eeffae" />
              </g>
            </g>
          ))
        : water[picture].map(({ x, y, delay, ripple }) => (
            <g key={x} transform={`translate(${x} ${y})`}>
              <path
                className="finale-drop"
                d="M4 -35L0 0"
                style={{ animationDelay: `${delay}ms` }}
              />
              {(picture === "rain" || ripple) && (
                <ellipse
                  className="finale-ripple"
                  rx={ripple ? 31 : 23}
                  ry={ripple ? 7 : 9}
                  style={{ animationDelay: `${delay + 310}ms` }}
                />
              )}
            </g>
          ))}
    </g>
  );
}
