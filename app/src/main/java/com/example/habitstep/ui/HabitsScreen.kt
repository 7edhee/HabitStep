package com.example.habitstep.ui

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.collectAsState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.example.habitstep.HabitViewModel
import com.example.habitstep.data.Habit
import com.example.habitstep.data.HabitCompletion
import com.example.habitstep.util.StreakUtils
import com.example.habitstep.util.currentDateKey

@Composable
fun HabitsScreen(viewModel: HabitViewModel, onGoToToday: () -> Unit) {
    val habits by viewModel.habits.collectAsState()
    val completions by viewModel.completions.collectAsState()
    val steps by viewModel.stepsToday.collectAsState()
    var showAddHabit by remember { mutableStateOf(false) }

    Box(modifier = Modifier.fillMaxSize()) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(16.dp)
        ) {
            Spacer(modifier = Modifier.height(8.dp))
            Text(text = "My Habits", style = MaterialTheme.typography.headline)
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "Track daily habits and build streaks.",
                style = MaterialTheme.typography.bodyMedium,
                color = MaterialTheme.colorScheme.onSurfaceVariant
            )
            Spacer(modifier = Modifier.height(16.dp))

            if (habits.isEmpty()) {
                Text(
                    text = "No habits yet. Add one to get started!",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant
                )
            }

            habits.forEach { habit ->
                val completed = viewModel.isHabitCompletedToday(
                    habit = habit,
                    steps = steps,
                    completions = completions.filter { it.dateKey == currentDateKey() }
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
            Spacer(modifier = Modifier.height(16.dp))
        }

        FloatingActionButton(
            onClick = { showAddHabit = true },
            modifier = Modifier.align(Alignment.BottomEnd).padding(16.dp)
        ) {
            Text(text = "+")
        }

        if (showAddHabit) {
            AddHabitDialog(viewModel = viewModel, onDismiss = { showAddHabit = false })
        }
    }
}
