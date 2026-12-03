package com.example.habitstep;

import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Plugin;

import java.util.ArrayList;
import java.util.List;

public class MainActivity extends BridgeActivity {
    @Override
    public List<Plugin> getPlugins() {
        List<Plugin> plugins = new ArrayList<>();
        plugins.add(new StepSensorPlugin());
        return plugins;
    }
}
