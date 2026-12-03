package com.example.habitstep;

import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;

import com.getcapacitor.JSObject;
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
        initSensor();
    }

    private void initSensor() {
        if (sensorManager == null) {
            sensorManager = getContext().getSystemService(SensorManager.class);
        }
        if (stepSensor == null && sensorManager != null) {
            stepSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        }
        if (!listening && stepSensor != null && sensorManager != null) {
            sensorManager.registerListener(new SensorEventListener() {
                @Override
                public void onSensorChanged(SensorEvent event) {
                    if (event.values.length > 0) {
                        cachedSteps = (int) event.values[0];
                    }
                }

                @Override
                public void onAccuracyChanged(Sensor sensor, int accuracy) {
                }
            }, stepSensor, SensorManager.SENSOR_DELAY_NORMAL);
            listening = true;
        }
    }

    @PluginMethod(returnType = PluginMethod.RETURN_PROMISE)
    public void getStepCount(PluginCall call) {
        initSensor();
        JSObject result = new JSObject();
        result.put("steps", (double) cachedSteps);
        call.resolve(result);
    }
}
