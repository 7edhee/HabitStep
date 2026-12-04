import { Capacitor } from '@capacitor/core';

export interface LocationStepStatus {
  /** Whether location updates are currently being received. */
  tracking: boolean;
  /** Whether a location permission (fine or coarse) is granted. */
  permission: boolean;
  /** Whether at least one usable location fix has been received. */
  ready: boolean;
  /** Distance walked today (metres) while tracking. */
  distanceMeters: number;
  /** Accuracy of the last fix in metres (-1 when unknown). */
  accuracy: number;
  /** Provider of the last fix ("gps", "network", ...). */
  provider: string;
  /** Timestamp of the last fix in ms (0 when unknown). */
  lastFix: number;
  /** Local date key (YYYY-MM-DD) the distance belongs to. */
  today: string;
}

export interface LocationStepPlugin {
  start(): Promise<LocationStepStatus>;
  stop(): Promise<LocationStepStatus>;
  getStatus(): Promise<LocationStepStatus>;
  reset(): Promise<LocationStepStatus>;
}

const LocationStep: LocationStepPlugin =
  Capacitor.registerPlugin<LocationStepPlugin>('LocationStep');

export default LocationStep;
