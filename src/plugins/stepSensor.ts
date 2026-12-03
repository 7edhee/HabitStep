import { Capacitor } from '@capacitor/core';
import type { Plugin } from '@capacitor/core';

export interface StepSensorPlugin {
  getStepCount(): Promise<{ steps: number }>;
}

const StepSensor: StepSensorPlugin = Capacitor.registerPlugin<StepSensor>('StepSensor');

export default StepSensor;
