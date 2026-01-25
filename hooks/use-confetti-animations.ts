import { useRef } from "react";
import { makeMutable, SharedValue } from "react-native-reanimated";

export interface ConfettiAnimation {
  x: SharedValue<number>;
  y: SharedValue<number>;
  rotation: SharedValue<number>;
  scale: SharedValue<number>;
  opacity: SharedValue<number>;
}

function createConfettiAnimation(): ConfettiAnimation {
  return {
    x: makeMutable(0),
    y: makeMutable(0),
    rotation: makeMutable(0),
    scale: makeMutable(1),
    opacity: makeMutable(1),
  };
}

export function useConfettiAnimations(count: number = 20): ConfettiAnimation[] {
  const animationsRef = useRef<ConfettiAnimation[] | null>(null);

  if (animationsRef.current === null) {
    animationsRef.current = Array.from({ length: count }, () =>
      createConfettiAnimation()
    );
  }

  return animationsRef.current;
}
