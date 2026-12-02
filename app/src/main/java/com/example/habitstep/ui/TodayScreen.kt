package com.example.habitstep.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.habitstep.HabitViewModel
import com.example.habitstep.data.Habit
import com.example.habitstep.data.HabitCompletion
import com.example.habitstep.data.Workout
import com.example.habitstep.util.StreakUtils
import com.example.habitstep.util.currentDateKey

private const val DEFAULT_STEP_GOAL = 5000

@Composable
fun TodayScreen(viewModel: HabitViewModel, onGoToHabits: () -> Unit) {
    val steps by viewModel.stepsToday.collectAsState()
    val habits by viewModel.habits.collectAsState()
    val completions by viewModel.completions.collectAsState()
    val workouts by viewModel.workouts.collectAsState()
    var showAddWorkout by remember { mutableStateOf(false) }

    val todayCompletions = completions.filter { it.dateKey == currentDateKey() }

    Box(modifier = Modifier.fillMaxSize()) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(16.dp)
        ) {
            Spacer(modifier = Modifier.height(8.dp))
            Text(text = greeting(), style = MaterialTheme.typography.headline)
            Text(
                text = currentDateKey(),
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(modifier = Modifier.height(16.dp))

            Card(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text(text = "Steps Today", style = MaterialTheme.typography.titleMedium)
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = steps.toString(),
                        style = MaterialTheme.typography.headline,
                        fontWeight = FontWeight.Bold
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    val progress = if (DEFAULT_STEP_GOAL > 0) (steps.toFloat() / DEFAULT_STEP_GOAL).coerceIn(0f, 1f) else 0f
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(8.dp)
                            .background(MaterialTheme.colorScheme.surfaceVariant, MaterialTheme.shapes.medium)
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth(progress)
                                .height(8.dp)
                                .background(MaterialTheme.colorScheme.primary, MaterialTheme.shapes.medium)
                        )
                    }
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = if (steps >= DEFAULT_STEP_GOAL.toLong()) "Goal reached!"
                        else "${(DEFAULT_STEP_GOAL - steps).toInt()} steps to go",
                        style = MaterialTheme.typography.bodyMedium
                    )
                }
            }

            Spacer(modifier = Modifier.height(16.dp))
            SectionHeader(title = "Today's Workouts", actionLabel = "Add", onAction = { showAddWorkout = true })
            if (workouts.isEmpty()) {
                Text(
                    text = "No workouts logged yet. Add one!",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            workouts.forEach { workout ->
                WorkoutRow(
                    workout = workout,
                    onDelete = { viewModel.deleteWorkout(workout = workout) }
                )
            }

            Spacer(modifier = Modifier.height(16.dp))
            SectionHeader(title = "Habits Today", actionLabel = "Manage", onAction = onGoToHabits)
            habits.filter { it.isActive }.forEach { habit ->
                val completed = viewModel.isHabitCompletedToday(
                    habit = habit,
                    steps = steps,
                    completions = todayCompletions
                )
                HabitCard(
                    habit = habit,
                    completed = completed,
                    currentStreak = StreakUtils.currentStreak(completions = completions, habitId = habit.id),
                    bestStreak = StreakUtils.bestStreak(completions = completions, habitId = habit.id),
                    onToggle = { viewModel.toggleCompletion(habitId = habit.id, dateKey = currentDateKey()) },
                    onDelete = { viewModel.deleteHabit(habit) }
                )
                Spacer(modifier = Modifier.height(8.dp))
            }
        }

        if (showAddWorkout) {
            AddWorkoutDialog(viewModel = viewModel, onDismiss = { showAddWorkout = false })
        }
    }
}

@Composable
private fun SectionHeader(title: String, actionLabel: String, onAction: () -> Unit) {
    Row(
        modifier = Modifier.fillMaxWidth(),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Text(
            text = title,
            style = MaterialTheme.typography.titleLarge,
            modifier = Modifier.weight(1f)
        )
        TextButton(onClick = onAction) {
            Text(text = actionLabel)
        }
    }
}

@Composable
private fun WorkoutRow(workout: Workout, onDelete: () -> Unit) {
    Card(modifier = Modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth().padding(16.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(text = workout.type, style = MaterialTheme.typography.titleMedium)
                Text(
                    text = "${workout.minutes} min • ${workout.caloriesBurned ?: 0} kcal",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }
            TextButton(onClick = onDelete) {
                Text(text = "Delete")
            }
        }
    }
}

private fun greeting(): String {
    val hour = java.time.LocalTime.now().hour
    return when {
        hour < 5 -> "Still up?"
        hour < 12 -> "Good morning"
        hour < 18 -> "Good afternoon"
        else -> "Good evening"
    }
}
