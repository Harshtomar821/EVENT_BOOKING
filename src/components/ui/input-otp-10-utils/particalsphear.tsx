
"use client";

import { motion } from "motion/react";

interface ParticleSphereAnimationProps {
  className?: string;
}

const particles = Array.from({ length: 90 }, (_, i) => {
  const phi = Math.acos(1 - (2 * (i + 0.5)) / 90);
  const theta = Math.PI * (1 + Math.sqrt(5)) * i;

  const x = 50 + 46 * Math.sin(phi) * Math.cos(theta);
  const y = 50 + 46 * Math.sin(phi) * Math.sin(theta);
  const z = Math.cos(phi);

  return {
    x,
    y,
    z,
    size: 0.5 + ((i % 4) * 0.35),
    delay: (i % 10) * 0.1,
  };
});

export default function ParticleSphereAnimation({
  className,
}: ParticleSphereAnimationProps) {
  return (
    <motion.div
      className={className}
      animate={{ rotateY: 360, rotateX: 360 }}
      transition={{
        rotateY: {
          duration: 18,
          repeat: Infinity,
          ease: "linear",
        },
        rotateX: {
          duration: 25,
          repeat: Infinity,
          ease: "linear",
        },
      }}
      style={{ perspective: 600 }}
    >
      <svg
        viewBox="0 0 100 100"
        className="h-full w-full overflow-visible"
      >
        <defs>
          <radialGradient id="particle-glow">
            <stop offset="0%" stopColor="#60a5fa" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle
          cx="50"
          cy="50"
          r="38"
          fill="url(#particle-glow)"
          opacity="0.12"
        />

        {particles.map((particle, index) => (
          <motion.circle
            key={index}
            cx={particle.x}
            cy={particle.y}
            r={particle.size}
            fill={particle.z > 0 ? "#93c5fd" : "#818cf8"}
            initial={{ opacity: 0.3 }}
            animate={{
              opacity: [
                0.25,
                particle.z > 0 ? 1 : 0.5,
                0.25,
              ],
              scale: [0.8, 1.3, 0.8],
            }}
            transition={{
              duration: 2 + (index % 4),
              delay: particle.delay,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
        ))}
      </svg>
    </motion.div>
  );
}
