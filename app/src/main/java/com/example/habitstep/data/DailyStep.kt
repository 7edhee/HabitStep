package com.example.habitstep.data

import androidx.room.Entity
import androidx.room.Index
import androidx.room.PrimaryKey

@Entity(
    tableName = "daily_steps",
    indices = [Index(value = ["dateKey"], unique = true)]
)
data class DailyStep(
    @PrimaryKey(autoGenerate = true) val id: Long = 0L,
    val dateKey: String,
    val steps: Long
)
