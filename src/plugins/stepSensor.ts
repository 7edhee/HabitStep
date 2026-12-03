import { Capacitor } from '@capacitor/core';
import type { Plugin } from '@capacitor/core';

export interface StepSensorPlugin {
  getStepCount(): Promise<{ steps: number; ready: boolean }>;
}

const StepSensor: StepSensorPlugin = Capacitor.registerPlugin<StepSensorPlugin>('StepSensor');

export default StepSensor;
