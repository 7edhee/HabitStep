package com.example.habitstep.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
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

@Composable
fun HabitStepApp() {
    val viewModel: HabitViewModel = viewModel()

    LaunchedEffect(Unit) {
        viewModel.startStepsSensor()
    }

    var tab by remember { mutableStateOf(0) }

    Scaffold(
        bottomBar = { BottomBar(selectedTab = tab, onSelectTab = { tab = it }) }
    ) { innerPadding ->
        Box(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            when (tab) {
                0 -> TodayScreen(viewModel = viewModel, onGoToHabits = { tab = 1 })
                1 -> HabitsScreen(viewModel = viewModel, onGoToToday = { tab = 0 })
                2 -> StatsScreen(viewModel = viewModel)
            }
        }
    }
}

@Composable
fun BottomBar(selectedTab: Int, onSelectTab: (Int) -> Unit) {
    Surface(color = MaterialTheme.colorScheme.surface) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(64.dp)
                .navigationBarsPadding(),
            horizontalArrangement = Arrangement.SpaceEvenly
        ) {
            TabItem(
                modifier = Modifier.weight(1f).clickable { onSelectTab(0) },
                label = "Today",
                selected = selectedTab == 0
            )
            TabItem(
                modifier = Modifier.weight(1f).clickable { onSelectTab(1) },
                label = "Habits",
                selected = selectedTab == 1
            )
            TabItem(
                modifier = Modifier.weight(1f).clickable { onSelectTab(2) },
                label = "Stats",
                selected = selectedTab == 2
            )
        }
    }
}

@Composable
private fun TabItem(modifier: Modifier, label: String, selected: Boolean) {
    Column(
        modifier = modifier,
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelLarge,
            fontWeight = if (selected) FontWeight.Bold else FontWeight.Normal,
            color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant
        )
    }
}
