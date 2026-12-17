<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('email')->nullable()->change();
            $table->string('login_id')->nullable()->unique();
            $table->enum('role', ['society', 'officer', 'doctor'])->default('society');
        });

        Schema::create('regionals', function (Blueprint $table) {
            $table->id();
            $table->string('province');
            $table->string('district');
            $table->unique(['province', 'district']);
        });

        Schema::create('societies', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained();
            $table->foreignId('regional_id')->constrained('regionals');
            $table->date('born_date');
            $table->enum('gender', ['male', 'female']);
            $table->text('address');
            $table->timestamps();
        });

        Schema::create('spots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('regional_id')->constrained('regionals');
            $table->string('name')->unique();
            $table->string('address');
            $table->unsignedTinyInteger('serve')->default(3);
            $table->unsignedInteger('capacity');
        });

        Schema::create('vaccines', function (Blueprint $table) {
            $table->id();
            $table->string('name')->unique();
        });

        Schema::create('spot_vaccines', function (Blueprint $table) {
            $table->foreignId('spot_id')->constrained();
            $table->foreignId('vaccine_id')->constrained();
            $table->primary(['spot_id', 'vaccine_id']);
        });

        Schema::create('medicals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained();
            $table->foreignId('spot_id')->nullable()->constrained();
            $table->enum('role', ['officer', 'doctor']);
        });

        Schema::create('consultations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('society_id')->constrained('societies');
            $table->foreignId('doctor_id')->nullable()->constrained('medicals');
            $table->enum('status', ['pending', 'accepted', 'declined'])->default('pending');
            $table->text('disease_history')->nullable();
            $table->text('current_symptoms')->nullable();
            $table->text('doctor_notes')->nullable();
            $table->timestamps();
        });

        Schema::create('vaccinations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('consultation_id')->unique()->constrained();
            $table->foreignId('society_id')->constrained('societies');
            $table->foreignId('spot_id')->constrained();
            $table->foreignId('vaccine_id')->nullable()->constrained();
            $table->foreignId('doctor_id')->nullable()->constrained('medicals');
            $table->foreignId('officer_id')->nullable()->constrained('medicals');
            $table->unsignedTinyInteger('dose');
            $table->date('date');
            $table->date('vaccinated_on')->nullable();
            $table->enum('status', ['pending', 'approved', 'vaccinated'])->default('pending');
            $table->timestamps();
            $table->unique(['society_id', 'dose']);
        });
    }

    public function down(): void
    {
        foreach (['vaccinations', 'consultations', 'medicals', 'spot_vaccines', 'vaccines', 'spots', 'societies', 'regionals'] as $table) {
            Schema::dropIfExists($table);
        }

        Schema::table('users', function (Blueprint $table) {
            $table->dropUnique(['login_id']);
            $table->dropColumn(['login_id', 'role']);
        });
    }
};
