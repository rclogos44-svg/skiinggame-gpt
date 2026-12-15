# Sundrift

Original WebGL 2 freestyle skiing prototype. Use Node 22.12+ and run `npm install` then `npm run dev`. Open the local Vite URL. Use `npm test` for deterministic simulation checks and `npm run build` for the static dist folder.

## North Bowl

Enter or Start drops in. Ride straight for the practice jump. Blue paint marks lips. Head left for big air, center for progressive kickers or right for rails and boxes. A banked channel on the far right returns to the finish approach. Keys 1–6 select summit, flow, gap, first box, banks and final jump. R or Y retries. The run loops after the finish.

- WASD / left stick steers and weights the skis. Pull back to brake.
- Arrows / right stick twist and lean. Hold through takeoff for spins or flips. Combine axes for off-axis motion. Countersteer to shift the skis.
- Hold Space / either trigger to load, release to jump. Shift / A tucks to rotate faster. Q or E / bumpers reach for a ski. W/S changes reach.
- Approach boxes straight and near center. Steer gently while sliding. Align forward or backward before landing.
- P / Start pauses. H shows controls. Drag to look. F shows telemetry. G cycles low, medium and high pixel caps (0.75, 1.25, 1.75). Use low if frames drop.

## Model

Y up, downhill toward negative Z, meters and seconds. A 120 Hz custom solver samples six ski points against the park height function. The mesh samples the same function on a grid. Tuning lives in tuning.ts. Air rotation uses a reduced inertia model with limited assist. Support and steering are aggregated at the body. Ski flex, joints, grabs and falls are procedural approximations. Rail contacts use short discrete steps and can miss at speed. M toggles synthesized wind, edge, rail and impact sounds after keyboard or pointer interaction. Clothing uses procedural profiles with two-link limb IK. No full ragdoll or hardware-specific optimization. Standard mapping gamepad expected.
