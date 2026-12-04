package com.example.habitstep;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Plugin;

public class MainActivity extends BridgeActivity {

    public MainActivity() {
        // Register the custom native step plugins
        initialPlugins.add(StepSensorPlugin.class);
        initialPlugins.add(LocationStepPlugin.class);
    }
}
