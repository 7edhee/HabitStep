package com.example.habitstep;

import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Logger;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "StepSensor")
public class StepSensorPlugin extends Plugin {

    private SensorManager sensorManager;
    private Sensor stepSensor;
    private int cachedSteps = 0;
    private boolean listening = false;

    @Override
    public void load() {
        // Register the step counter sensor as soon as the plugin loads
        Logger.d("StepSensor", "Plugin load: registering step sensor listener");
        initSensor();
    }

    private void initSensor() {
        if (sensorManager == null) {
            sensorManager = getContext().getSystemService(SensorManager.class);
            Logger.d("StepSensor", "SensorManager resolved: " + sensorManager);
        }
        if (stepSensor == null && sensorManager != null) {
            stepSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
            Logger.d("StepSensor", "Step sensor resolved: " + stepSensor);
        }
        if (!listening && stepSensor != null && sensorManager != null) {
            sensorManager.registerListener(new SensorEventListener() {
                @Override
                public void onSensorChanged(SensorEvent event) {
                    if (event.values.length > 0) {
                        cachedSteps = (int) event.values[0];
                    }
                    Logger.d("StepSensor", "Sensor event, steps=" + cachedSteps);
                }

                @Override
                public void onAccuracyChanged(Sensor sensor, int accuracy) {
                }
            }, stepSensor, SensorManager.SENSOR_DELAY_NORMAL);
            listening = true;
            Logger.d("StepSensor", "Step sensor listener registered");
        }
    }

    @PluginMethod(returnType = PluginMethod.RETURN_PROMISE)
    public void getStepCount(PluginCall call) {
        initSensor();
        Logger.d("StepSensor", "getStepCount called, cachedSteps=" + cachedSteps);
        JSObject result = new JSObject();
        result.put("steps", (double) cachedSteps);
        call.resolve(result);
    }
}
