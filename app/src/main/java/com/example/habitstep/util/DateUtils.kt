package com.example.habitstep.util

import java.time.LocalDate

object DateUtils {
    fun currentDateKey(): String = LocalDate.now().toString()
}
