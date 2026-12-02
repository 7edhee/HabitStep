package com.example.habitstep.data

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "workouts")
data class Workout(
    @PrimaryKey(autoGenerate = true) val id: Long = 0L,
    val type: String,
    val minutes: Int,
    val caloriesBurned: Int? = null,
    val timestamp: Long = System.currentTimeMillis()
)
