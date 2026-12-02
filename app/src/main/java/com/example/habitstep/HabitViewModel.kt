package com.example.habitstep

import android.app.Application
import android.content.Context
import android.content.SharedPreferences
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.StateFlow
import androidx.lifecycle.SharingStarted
import androidx.lifecycle.asStateFlow
import androidx.lifecycle.stateIn
import androidx.lifecycle.viewModelScope
import com.example.habitstep.data.AppDatabase
import com.example.habitstep.data.DailyStep
import com.example.habitstep.data.Habit
import com.example.habitstep.data.HabitCompletion
import com.example.habitstep.data.Workout
import com.example.habitstep.util.currentDateKey
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.launch

class HabitViewModel(app: Application) : AndroidViewModel(app) {

    private val db = AppDatabase.getInstance(app)
    private val prefs: SharedPreferences = app.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    val habits: StateFlow<List<Habit>> = db.habitDao().observeHabits()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val completions: StateFlow<List<HabitCompletion>> = db.habitCompletionDao().observeAll()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    val workouts: StateFlow<List<Workout>> = db.workoutDao().observeWorkouts()
        .stateIn(viewModelScope, SharingStarted.WhileSubscribed(5_000), emptyList())

    private val _stepsToday = MutableStateFlow(0L)
    val stepsToday: StateFlow<Long> = _stepsToday.asStateFlow()

    private val _stepSensorAvailable = MutableStateFlow(false)
    val stepSensorAvailable: StateFlow<Boolean> = _stepSensorAvailable.asStateFlow()

    private var sensorManager: SensorManager? = null
    private var stepSensor: Sensor? = null
    private var stepListener: SensorEventListener? = null
    private var baselineSteps = prefs.getLong("step_baseline", 0L)
    private var currentDayKey: String = currentDateKey()
    private var lastPersistedSteps = Long.MIN_VALUE

    fun startStepsSensor() {
        val manager = getApplication<Application>().getSystemService(Context.SENSOR_SERVICE) as? SensorManager
        val sensor = manager?.getDefaultSensor(Sensor.TYPE_STEP_COUNTER)
        sensorManager = manager
        stepSensor = sensor
        _stepSensorAvailable.value = sensor != null
        if (sensor == null) return

        val listener = object : SensorEventListener {
            override fun onAccuracyChanged(sensor: Sensor, accuracy: Int) { }

            override fun onSensorChanged(event: SensorEvent) {
                val total = event.values.firstOrNull()?.toLong() ?: return
                val todayKey = currentDateKey()
                if (todayKey != currentDayKey) {
                    currentDayKey = todayKey
                    _stepsToday.value = 0L
                }
                val delta = if (total < baselineSteps) 0L else (total - baselineSteps)
                baselineSteps = total
                val newSteps = _stepsToday.value + delta
                _stepsToday.value = newSteps
                persistDailySteps(newSteps)
            }
        }

        stepListener = listener
        sensorManager?.registerListener(listener, stepSensor, SensorManager.SENSOR_DELAY_NORMAL)
    }

    fun stopStepsSensor() {
        val listener = stepListener
        val manager = sensorManager
        val sensor = stepSensor
        if (listener != null && manager != null && sensor != null) {
            manager.unregisterListener(listener, sensor)
        }
        sensorManager = null
        stepSensor = null
        stepListener = null
    }

    override fun onCleared() {
        stopStepsSensor()
        super.onCleared()
    }

    private fun persistDailySteps(steps: Long) {
        if (steps == lastPersistedSteps) return
        lastPersistedSteps = steps
        viewModelScope.launch {
            val key = currentDateKey()
            db.dailyStepDao().upsert(DailyStep(dateKey = key, steps = steps))

            val stepHabits = habits.value.filter { it.goalSteps != null && it.goalSteps > 0 && it.isActive }
            for (habit in stepHabits) {
                val achieved = steps >= (habit.goalSteps ?: 0)
                db.habitCompletionDao().upsert(
                    HabitCompletion(
                        habitId = habit.id,
                        dateKey = key,
                        completed = achieved
                    )
                )
            }
        }
    }

    fun addHabit(name: String, goalSteps: Int?) = viewModelScope.launch {
        db.habitDao().insert(Habit(name = name, goalSteps = goalSteps))
    }

    fun deleteHabit(habit: Habit) = viewModelScope.launch {
        db.habitDao().delete(habit)
    }

    fun toggleCompletion(habitId: Long, dateKey: String) = viewModelScope.launch {
        if (db.habitCompletionDao().countCompletion(habitId = habitId, dateKey = dateKey) > 0) {
            db.habitCompletionDao().deleteForDate(habitId = habitId, dateKey = dateKey)
        } else {
            db.habitCompletionDao().insert(
                HabitCompletion(
                    habitId = habitId,
                    dateKey = dateKey,
                    completed = true
                )
            )
        }
    }

    fun addWorkout(type: String, minutes: Int, caloriesBurned: Int?) = viewModelScope.launch {
        db.workoutDao().insert(
            Workout(
                type = type,
                minutes = minutes,
                caloriesBurned = caloriesBurned
            )
        )
    }

    fun deleteWorkout(workout: Workout) = viewModelScope.launch {
        db.workoutDao().delete(workout)
    }

    fun isHabitCompletedToday(
        habit: Habit,
        steps: Long,
        completions: List<HabitCompletion>
    ): Boolean {
        val key = currentDateKey()
        val manual = completions.any { it.habitId == habit.id && it.dateKey == key && it.completed }
        return if (habit.goalSteps != null) {
            steps >= (habit.goalSteps ?: 0)
        } else {
            manual
        }
    }

    companion object {
        const val PREFS_NAME = "habitstep_prefs"
    }
}
