import React from 'react';
import { motion } from 'motion/react';

interface MotionIconProps {
  children: React.ReactNode;
  preset?: 'tilt' | 'pop' | 'nudge';
  active?: boolean;
  className?: string;
}

export const MotionIcon: React.FC<MotionIconProps> = ({
  children,
  preset = 'tilt',
  active = false,
  className = 'inline-flex items-center justify-center shrink-0',
}) => {
  const hoverAnim =
    preset === 'pop'
      ? { scale: 1.18 }
      : preset === 'nudge'
        ? { x: 2, scale: 1.08 }
        : { scale: 1.14, rotate: 6 };

  return (
    <motion.span
      animate={active ? { scale: 1.06 } : { scale: 1 }}
      whileHover={hoverAnim}
      whileTap={{ scale: 0.88 }}
      transition={{ type: 'spring', stiffness: 420, damping: 22 }}
      className={className}
    >
      {children}
    </motion.span>
  );
};
