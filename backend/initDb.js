import pool from './config/db.js';
import bcrypt from 'bcrypt';

async function initDb() {
  try {
    console.log('Connecting to database and initializing tables...');
    
    // Create Users/Students Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS students (
        id INT AUTO_INCREMENT PRIMARY KEY,
        matricule VARCHAR(50) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        first_name VARCHAR(100) NOT NULL,
        last_name VARCHAR(100) NOT NULL,
        specialty VARCHAR(100) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create Admins Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS admins (
        id INT AUTO_INCREMENT PRIMARY KEY,
        username VARCHAR(50) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create Registrations Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS registrations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id INT NOT NULL,
        status ENUM('not_started', 'pending', 'approved', 'rejected') DEFAULT 'not_started',
        admin_feedback TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
      )
    `);

    // Create Documents Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS documents (
        id INT AUTO_INCREMENT PRIMARY KEY,
        registration_id INT NOT NULL,
        document_type ENUM('recu_paiement', 'cin', 'photo', 'releves_notes', 'medical_cert') NOT NULL,
        file_url VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (registration_id) REFERENCES registrations(id) ON DELETE CASCADE
      )
    `);

    // Create Schedule Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS schedule (
        id INT AUTO_INCREMENT PRIMARY KEY,
        specialty VARCHAR(100) NOT NULL,
        day_of_week VARCHAR(20) NOT NULL,
        subject VARCHAR(100) NOT NULL,
        type ENUM('Cours', 'TD', 'TP') NOT NULL,
        classroom VARCHAR(50) NOT NULL,
        professor VARCHAR(100) NOT NULL,
        start_time TIME NOT NULL,
        end_time TIME NOT NULL
      )
    `);

    // Create Absences Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS absences (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id INT NOT NULL,
        subject VARCHAR(100) NOT NULL,
        date DATE NOT NULL,
        hours INT NOT NULL,
        justified BOOLEAN DEFAULT FALSE,
        status ENUM('pending', 'approved', 'rejected') DEFAULT 'pending',
        certificate_url VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
      )
    `);

    // Create Courses Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS courses (
        id INT AUTO_INCREMENT PRIMARY KEY,
        specialty VARCHAR(100) NOT NULL,
        subject VARCHAR(100) NOT NULL,
        title VARCHAR(200) NOT NULL,
        type ENUM('pdf', 'book_catalog') NOT NULL,
        file_url VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create Results Table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS results (
        id INT AUTO_INCREMENT PRIMARY KEY,
        student_id INT NOT NULL,
        semester VARCHAR(20) NOT NULL,
        module_name VARCHAR(100) NOT NULL,
        credits INT NOT NULL,
        coefficient FLOAT NOT NULL,
        grade FLOAT NOT NULL,
        status ENUM('Admis', 'Refusé', 'Ajourné') NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
      )
    `);

    console.log('Tables created successfully.');

    // Seed Admin User
    const adminPassword = await bcrypt.hash('admin123', 10);
    await pool.query(
      `INSERT IGNORE INTO admins (username, password_hash) VALUES (?, ?)`,
      ['admin', adminPassword]
    );

    // Seed Test Student
    const studentPassword = await bcrypt.hash('password123', 10);
    const [studentResult] = await pool.query(
      `INSERT INTO students (matricule, password_hash, first_name, last_name, specialty) 
       SELECT '123456', ?, 'Test', 'Student', 'Genie Biomedical' 
       WHERE NOT EXISTS (SELECT 1 FROM students WHERE matricule = '123456')`,
      [studentPassword]
    );

    if (studentResult.insertId) {
      await pool.query(
        `INSERT INTO registrations (student_id, status) VALUES (?, 'not_started')`,
        [studentResult.insertId]
      );
      console.log('Test student created (matricule: 123456, password: password123)');
      
      // Seed Academic Data for Test Student
      await pool.query(
        `INSERT INTO schedule (specialty, day_of_week, subject, type, classroom, professor, start_time, end_time) VALUES
        ('Genie Biomedical', 'Lundi', 'Anatomie', 'Cours', 'Amphi A', 'Dr. Ben Ali', '08:30:00', '10:00:00'),
        ('Genie Biomedical', 'Mardi', 'Biophysique', 'TD', 'Salle 12', 'Dr. Trabelsi', '10:15:00', '11:45:00')`
      );

      await pool.query(
        `INSERT INTO absences (student_id, subject, date, hours, justified, status) VALUES
        (?, 'Anatomie', '2026-06-10', 2, false, 'pending')`,
        [studentResult.insertId]
      );

      await pool.query(
        `INSERT INTO courses (specialty, subject, title, type, file_url) VALUES
        ('Genie Biomedical', 'Anatomie', "Introduction à l'anatomie médicale", 'pdf', '/courses/anatomie_intro.pdf'),
        ('Genie Biomedical', 'Biophysique', 'Manuel de Biophysique', 'book_catalog', 'Bibliothèque centrale')`
      );

      await pool.query(
        `INSERT INTO results (student_id, semester, module_name, credits, coefficient, grade, status) VALUES
        (?, 'Semestre 1', 'Anatomie', 4, 2.0, 14.5, 'Admis'),
        (?, 'Semestre 1', 'Biophysique', 3, 1.5, 9.0, 'Refusé')`,
        [studentResult.insertId, studentResult.insertId]
      );
    }

    console.log('Database initialized successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Error initializing database:', error);
    process.exit(1);
  }
}

initDb();
