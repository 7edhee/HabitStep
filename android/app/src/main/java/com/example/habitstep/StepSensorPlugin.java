package com.example.habitstep;

import android.Manifest;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.provider.Settings;
import android.util.Log;

import androidx.core.content.ContextCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

@CapacitorPlugin(
    name = "StepSensor",
    permissions = {
        @Permission(
            alias = "activity",
            strings = { Manifest.permission.ACTIVITY_RECOGNITION }
        )
    }
)
public class StepSensorPlugin extends Plugin {

    private static final String TAG = "StepSensor";

    private SensorManager sensorManager;
    private Sensor stepSensor;
    private SensorEventListener sensorListener;
    private int cachedSteps = 0;
    private boolean listening = false;
    private boolean hasReading = false;
    private boolean requestingPermission = false;
    private boolean permissionDenied = false;

    @Override
    public void load() {
        Log.d(TAG, "Plugin loaded");
        // Only touch the sensor once we are allowed to. Registering a step
        // counter listener without ACTIVITY_RECOGNITION throws on Android 10+.
        if (hasActivityPermission()) {
            initSensor();
        }
    }

    @Override
    protected void handleOnResume() {
        if (hasActivityPermission()) {
            initSensor();
        }
    }

    @Override
    protected void handleOnDestroy() {
        if (sensorManager != null && sensorListener != null) {
            sensorManager.unregisterListener(sensorListener);
        }
        listening = false;
        sensorListener = null;
    }

    private boolean hasActivityPermission() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            return true;
        }
        return ContextCompat.checkSelfPermission(
            getContext(),
            Manifest.permission.ACTIVITY_RECOGNITION
        ) == PackageManager.PERMISSION_GRANTED;
    }

    private int getBootCount() {
        try {
            return Settings.Global.getInt(
                getContext().getContentResolver(),
                Settings.Global.BOOT_COUNT,
                -1
            );
        } catch (Exception e) {
            return -1;
        }
    }

    private void initSensor() {
        if (sensorManager == null) {
            sensorManager = getContext().getSystemService(SensorManager.class);
            Log.d(TAG, "SensorManager resolved: " + sensorManager);
        }
        if (stepSensor == null && sensorManager != null) {
            stepSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
            Log.d(TAG, "Step counter sensor resolved: " + stepSensor);
        }
        if (!listening && stepSensor != null && sensorManager != null && hasActivityPermission()) {
            try {
                sensorListener = new SensorEventListener() {
                    @Override
                    public void onSensorChanged(SensorEvent event) {
                        if (event.values.length > 0) {
                            cachedSteps = (int) event.values[0];
                            hasReading = true;
                        }
                        Log.d(TAG, "Sensor event, raw steps=" + cachedSteps);
                    }

                    @Override
                    public void onAccuracyChanged(Sensor sensor, int accuracy) {
                    }
                };
                sensorManager.registerListener(
                    sensorListener,
                    stepSensor,
                    SensorManager.SENSOR_DELAY_NORMAL
                );
                listening = true;
                Log.d(TAG, "Step counter listener registered");
            } catch (SecurityException e) {
                Log.e(TAG, "Missing permission while registering step sensor", e);
                sensorListener = null;
            }
        }
    }

    private void resolveSteps(PluginCall call) {
        initSensor();
        JSObject result = new JSObject();
        // Raw value is the cumulative step count since the device booted.
        // The JS layer turns it into "steps today" using a stored baseline.
        result.put("steps", (double) cachedSteps);
        // `ready` is false until the sensor has emitted its first event.
        // Without it, a default of 0 could be mistaken for a real baseline.
        result.put("ready", hasReading);
        // Boot count lets the app tell a device reboot (counter reset) apart
        // from a sensor glitch that reports a smaller value.
        result.put("bootCount", getBootCount());
        result.put("sensorPresent", stepSensor != null);
        result.put("permission", hasActivityPermission());
        Log.d(
            TAG,
            "getStepCount -> " + cachedSteps
                + " (ready=" + hasReading
                + ", present=" + (stepSensor != null)
                + ", permission=" + hasActivityPermission()
                + ", boot=" + getBootCount() + ")"
        );
        call.resolve(result);
    }

    @PluginMethod(returnType = PluginMethod.RETURN_PROMISE)
    public void getStepCount(PluginCall call) {
        if (hasActivityPermission()) {
            permissionDenied = false;
            resolveSteps(call);
            return;
        }

        if (requestingPermission) {
            call.reject("Step sensor permission request already in progress");
            return;
        }

        if (permissionDenied) {
            call.reject("ACTIVITY_RECOGNITION permission is required to count steps");
            return;
        }

        requestingPermission = true;
        Log.d(TAG, "Requesting ACTIVITY_RECOGNITION permission");
        requestPermissionForAlias("activity", call, "activityPermissionCallback");
    }

    @PermissionCallback
    private void activityPermissionCallback(PluginCall call) {
        requestingPermission = false;
        if (getPermissionState("activity") == PermissionState.GRANTED) {
            permissionDenied = false;
            Log.d(TAG, "ACTIVITY_RECOGNITION granted");
            resolveSteps(call);
        } else {
            permissionDenied = true;
            Log.w(TAG, "ACTIVITY_RECOGNITION denied");
            call.reject("ACTIVITY_RECOGNITION permission is required to count steps");
        }
    }
}
