import { Capacitor } from '@capacitor/core';

export interface StepSensorReading {
  /** Cumulative step count reported by the sensor since the device booted. */
  steps: number;
  /** False until the sensor has emitted at least one real reading. */
  ready: boolean;
  /** Android boot count, used to detect reboots (counter reset). -1 if unknown. */
  bootCount: number;
  /** Whether the device exposes a hardware step counter sensor. */
  sensorPresent: boolean;
  /** Whether ACTIVITY_RECOGNITION is granted. */
  permission: boolean;
}

export interface StepSensorPlugin {
  getStepCount(): Promise<StepSensorReading>;
}

const StepSensor: StepSensorPlugin = Capacitor.registerPlugin<StepSensorPlugin>('StepSensor');

export default StepSensor;
