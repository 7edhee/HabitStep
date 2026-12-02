package com.example.habitstep

import android.app.Application
import com.example.habitstep.data.AppDatabase

class HabitStepApplication : Application() {
    override fun onCreate() {
        super.onCreate()
        AppDatabase.getInstance(this)
    }
}
