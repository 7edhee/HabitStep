package com.example.habitstep;

import android.content.Context;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginResult;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.PluginMethod;

@CapacitorPlugin(name = "StepSensor")
public class StepSensorPlugin extends Plugin {

    private SensorManager sensorManager;
    private Sensor stepSensor;
    private int cachedSteps = 0;
    private boolean listening = false;

    private void initSensor() {
        if (sensorManager == null) {
            sensorManager = getContext().getSystemService(SensorManager.class);
        }
        if (stepSensor == null) {
            stepSensor = sensorManager.getDefaultSensor(Sensor.TYPE_STEP_COUNTER);
        }
        if (!listening && stepSensor != null) {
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

    @PluginMethod(returnType = PluginMethod.ReturnType.Promise, callback = "getStepCount", thread = 0)
    public void getStepCount(final PluginCall call) {
        initSensor();
        JSObject result = new JSObject();
        result.put("steps", (double) cachedSteps);
        call.resolve(result);
    }
}
