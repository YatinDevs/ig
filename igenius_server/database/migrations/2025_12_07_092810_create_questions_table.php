<?php
// database/migrations/xxxx_create_questions_table.php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('question_set_id')->constrained()->onDelete('cascade');
            $table->integer('question_number'); // 10, 20, 30, 40, 50, 60, 70, 80
            $table->json('data'); // Stores the complete grid/table data
            $table->json('answers'); // Stores calculated answers
            $table->string('difficulty')->default('medium'); // easy, medium, hard
            $table->integer('time_estimate')->nullable(); // in seconds
            $table->timestamps();
            
            // Each question set can only have one question per number
            $table->unique(['question_set_id', 'question_number']);
            
            // Index for faster queries
            $table->index(['question_set_id', 'question_number']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('questions');
    }
};