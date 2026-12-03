package com.example.habitstep;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Plugin;

public class MainActivity extends BridgeActivity {

    public MainActivity() {
        // Register the custom native StepSensor plugin
        initialPlugins.add(StepSensorPlugin.class);
    }
}
