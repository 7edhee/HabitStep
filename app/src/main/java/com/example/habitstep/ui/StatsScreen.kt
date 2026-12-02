package com.example.habitstep.ui

import androidx.compose.foundation.layout.Column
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
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.habitstep.HabitViewModel
import com.example.habitstep.util.StreakUtils

@Composable
fun StatsScreen(viewModel: HabitViewModel) {
    val habits by viewModel.habits.collectAsState()
    val completions by viewModel.completions.collectAsState()
    val workouts by viewModel.workouts.collectAsState()
    val steps by viewModel.stepsToday.collectAsState()

    val bestStreak = habits.map { StreakUtils.bestStreak(completions = completions, habitId = it.id) }.maxOrNull() ?: 0
    val totalCheckIns = completions.count { it.completed }
    val totalWorkouts = workouts.size
    val totalMinutes = workouts.sumOf { it.minutes }
    val totalCalories = workouts.sumOf { it.caloriesBurned ?: 0 }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .verticalScroll(rememberScrollState())
            .padding(16.dp)
    ) {
        Spacer(modifier = Modifier.height(8.dp))
        Text(text = "Stats", style = MaterialTheme.typography.headline)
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
            }
        }
        Spacer(modifier = Modifier.height(12.dp))
        Card(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(text = "Workouts", style = MaterialTheme.typography.titleMedium)
                Spacer(modifier = Modifier.height(8.dp))
                Text(text = "Logged: $totalWorkouts", style = MaterialTheme.typography.bodyLarge)
                Text(text = "Active time: $totalMinutes min", style = MaterialTheme.typography.bodyLarge)
                Text(text = "Calories burned: $totalCalories kcal", style = MaterialTheme.typography.bodyLarge)
            }
        }
        Spacer(modifier = Modifier.height(12.dp))
        Card(modifier = Modifier.fillMaxWidth()) {
            Column(modifier = Modifier.padding(16.dp)) {
                Text(text = "Streaks & Habits", style = MaterialTheme.typography.titleMedium)
                Spacer(modifier = Modifier.height(8.dp))
                Text(text = "Best streak: $bestStreak days", style = MaterialTheme.typography.bodyLarge)
                Text(text = "Check-ins completed: $totalCheckIns", style = MaterialTheme.typography.bodyLarge)
            }
        }
        Spacer(modifier = Modifier.height(24.dp))
    }
}
