-- =============================================
-- ISTMT Student Portal — Database Init Script
-- Adapted for MySQL 8.0 Docker Container
-- =============================================

CREATE DATABASE IF NOT EXISTS `istmt_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_general_ci;

USE `istmt_db`;

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+00:00";

-- --------------------------------------------------------
-- Table: users
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` char(36) NOT NULL DEFAULT (UUID()),
  `matricule` varchar(20) NOT NULL,
  `password_hash` text NOT NULL,
  `role` varchar(20) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `matricule` (`matricule`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Seed default admin account
-- --------------------------------------------------------
INSERT IGNORE INTO `users` (`id`, `matricule`, `password_hash`, `role`, `created_at`)
VALUES (UUID(), 'admin0001', '$2a$10$543NxAOFPTB.ZYPDzfEAFeETH7RdBROEiMhZuyDBhlXhrStmmc4MW', 'admin', NOW());

-- --------------------------------------------------------
-- Table: specialites
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `specialites` (
  `id` char(36) NOT NULL DEFAULT (UUID()),
  `code` varchar(20) NOT NULL,
  `nom` varchar(150) NOT NULL,
  `description` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: students
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `students` (
  `id` char(36) NOT NULL DEFAULT (UUID()),
  `user_id` char(36) NOT NULL,
  `nom` varchar(80) NOT NULL,
  `prenom` varchar(80) NOT NULL,
  `date_naissance` date DEFAULT NULL,
  `lieu_naissance` varchar(100) DEFAULT NULL,
  `cin` varchar(20) DEFAULT NULL,
  `genre` varchar(10) DEFAULT NULL,
  `email` varchar(150) DEFAULT NULL,
  `telephone` varchar(20) DEFAULT NULL,
  `adresse` text DEFAULT NULL,
  `niveau_etudes` varchar(50) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_students_user` (`user_id`),
  CONSTRAINT `fk_students_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: groupes
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `groupes` (
  `id` char(36) NOT NULL DEFAULT (UUID()),
  `specialite_id` char(36) NOT NULL,
  `code` varchar(20) NOT NULL,
  `nom` varchar(100) NOT NULL,
  `capacite` int NOT NULL DEFAULT 30,
  `annee_universitaire` varchar(10) NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`),
  KEY `fk_groupes_spec` (`specialite_id`),
  CONSTRAINT `fk_groupes_spec` FOREIGN KEY (`specialite_id`) REFERENCES `specialites` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: matieres
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `matieres` (
  `id` char(36) NOT NULL DEFAULT (UUID()),
  `specialite_id` char(36) NOT NULL,
  `code` varchar(20) NOT NULL,
  `nom` varchar(150) NOT NULL,
  `type` varchar(30) DEFAULT NULL,
  `coefficient` float NOT NULL DEFAULT 1,
  `credits_ects` int NOT NULL DEFAULT 3,
  `semestre` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `code` (`code`),
  KEY `fk_matieres_spec` (`specialite_id`),
  CONSTRAINT `fk_matieres_spec` FOREIGN KEY (`specialite_id`) REFERENCES `specialites` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: emploi_du_temps
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `emploi_du_temps` (
  `id` char(36) NOT NULL DEFAULT (UUID()),
  `groupe_id` char(36) NOT NULL,
  `matiere_id` char(36) NOT NULL,
  `nom_professeur` varchar(150) NOT NULL,
  `jour_semaine` varchar(15) NOT NULL,
  `heure_debut` time NOT NULL,
  `heure_fin` time NOT NULL,
  `salle` varchar(30) DEFAULT NULL,
  `type_seance` varchar(20) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_edt_matiere` (`matiere_id`),
  KEY `idx_emploi_groupe` (`groupe_id`),
  CONSTRAINT `fk_edt_groupe` FOREIGN KEY (`groupe_id`) REFERENCES `groupes` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_edt_matiere` FOREIGN KEY (`matiere_id`) REFERENCES `matieres` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: absences
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `absences` (
  `id` char(36) NOT NULL DEFAULT (UUID()),
  `student_id` char(36) NOT NULL,
  `emploi_id` char(36) NOT NULL,
  `date_absence` date NOT NULL,
  `justifie` tinyint(1) NOT NULL DEFAULT 0,
  `statut_justif` varchar(20) NOT NULL DEFAULT 'non_justifie',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_abs_emploi` (`emploi_id`),
  KEY `idx_absences_stu` (`student_id`),
  CONSTRAINT `fk_abs_emploi` FOREIGN KEY (`emploi_id`) REFERENCES `emploi_du_temps` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_abs_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: annonces
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `annonces` (
  `id` char(36) NOT NULL DEFAULT (UUID()),
  `created_by` char(36) DEFAULT NULL,
  `categorie` varchar(60) NOT NULL,
  `titre` varchar(200) NOT NULL,
  `contenu` text NOT NULL,
  `urgent` tinyint(1) NOT NULL DEFAULT 0,
  `published_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `expires_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_ann_user` (`created_by`),
  CONSTRAINT `fk_ann_user` FOREIGN KEY (`created_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: bibliotheque
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `bibliotheque` (
  `id` char(36) NOT NULL DEFAULT (UUID()),
  `specialite_id` char(36) DEFAULT NULL,
  `reference_code` varchar(30) NOT NULL,
  `titre` varchar(250) NOT NULL,
  `auteur` varchar(200) DEFAULT NULL,
  `type` varchar(30) DEFAULT NULL,
  `annee` int DEFAULT NULL,
  `disponibilite` varchar(20) NOT NULL DEFAULT 'disponible',
  `file_fiche_url` text DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `reference_code` (`reference_code`),
  KEY `fk_bib_spec` (`specialite_id`),
  CONSTRAINT `fk_bib_spec` FOREIGN KEY (`specialite_id`) REFERENCES `specialites` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: cartes_etudiantes
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `cartes_etudiantes` (
  `id` char(36) NOT NULL DEFAULT (UUID()),
  `student_id` char(36) NOT NULL,
  `qr_code_data` varchar(200) NOT NULL,
  `barcode` varchar(50) NOT NULL,
  `annee_universitaire` varchar(10) NOT NULL,
  `active` tinyint(1) NOT NULL DEFAULT 1,
  `date_emission` date NOT NULL DEFAULT (CURDATE()),
  `date_expiration` date NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `qr_code_data` (`qr_code_data`),
  UNIQUE KEY `barcode` (`barcode`),
  KEY `fk_carte_student` (`student_id`),
  CONSTRAINT `fk_carte_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: cours_ressources
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `cours_ressources` (
  `id` char(36) NOT NULL DEFAULT (UUID()),
  `matiere_id` char(36) NOT NULL,
  `titre` varchar(200) NOT NULL,
  `type_ressource` varchar(40) NOT NULL,
  `file_url` text NOT NULL,
  `taille_mo` float DEFAULT NULL,
  `uploaded_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_cr_matiere` (`matiere_id`),
  CONSTRAINT `fk_cr_matiere` FOREIGN KEY (`matiere_id`) REFERENCES `matieres` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: inscriptions
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `inscriptions` (
  `id` char(36) NOT NULL DEFAULT (UUID()),
  `student_id` char(36) NOT NULL,
  `specialite_id` char(36) NOT NULL,
  `statut` varchar(20) NOT NULL DEFAULT 'en_attente',
  `annee_universitaire` varchar(10) NOT NULL,
  `admin_feedback` text DEFAULT NULL,
  `submitted_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `reviewed_by` char(36) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_insc_reviewer` (`reviewed_by`),
  KEY `idx_inscriptions_stu` (`student_id`),
  KEY `idx_inscriptions_spec` (`specialite_id`),
  CONSTRAINT `fk_insc_reviewer` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_insc_spec` FOREIGN KEY (`specialite_id`) REFERENCES `specialites` (`id`),
  CONSTRAINT `fk_insc_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: documents_inscription
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `documents_inscription` (
  `id` char(36) NOT NULL DEFAULT (UUID()),
  `inscription_id` char(36) NOT NULL,
  `document_type` varchar(80) NOT NULL,
  `file_url` text NOT NULL,
  `statut` varchar(20) NOT NULL DEFAULT 'soumis',
  `uploaded_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_docinsc_insc` (`inscription_id`),
  CONSTRAINT `fk_docinsc_insc` FOREIGN KEY (`inscription_id`) REFERENCES `inscriptions` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: justificatifs
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `justificatifs` (
  `id` char(36) NOT NULL DEFAULT (UUID()),
  `absence_id` char(36) NOT NULL,
  `motif` text NOT NULL,
  `file_url` text DEFAULT NULL,
  `statut` varchar(20) NOT NULL DEFAULT 'en_attente',
  `submitted_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_just_absence` (`absence_id`),
  CONSTRAINT `fk_just_absence` FOREIGN KEY (`absence_id`) REFERENCES `absences` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: reclamations
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `reclamations` (
  `id` char(36) NOT NULL DEFAULT (UUID()),
  `student_id` char(36) NOT NULL,
  `reference_code` varchar(30) NOT NULL,
  `type_reclamation` varchar(60) NOT NULL,
  `titre` varchar(200) NOT NULL,
  `description` text NOT NULL,
  `statut` varchar(20) NOT NULL DEFAULT 'ouvert',
  `submitted_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `reviewed_at` timestamp NULL DEFAULT NULL,
  `reviewed_by` char(36) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `reference_code` (`reference_code`),
  KEY `fk_rec_student` (`student_id`),
  KEY `fk_rec_reviewer` (`reviewed_by`),
  CONSTRAINT `fk_rec_reviewer` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`),
  CONSTRAINT `fk_rec_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: reclamation_documents
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `reclamation_documents` (
  `id` char(36) NOT NULL DEFAULT (UUID()),
  `reclamation_id` char(36) NOT NULL,
  `file_url` text NOT NULL,
  `file_name` varchar(200) NOT NULL,
  `uploaded_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `fk_recdoc_rec` (`reclamation_id`),
  CONSTRAINT `fk_recdoc_rec` FOREIGN KEY (`reclamation_id`) REFERENCES `reclamations` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: resultats
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `resultats` (
  `id` char(36) NOT NULL DEFAULT (UUID()),
  `student_id` char(36) NOT NULL,
  `matiere_id` char(36) NOT NULL,
  `semestre` int NOT NULL,
  `note_ds` float DEFAULT NULL,
  `note_exam` float DEFAULT NULL,
  `note_tp` float DEFAULT NULL,
  `moyenne_finale` float DEFAULT NULL,
  `valide` tinyint(1) NOT NULL DEFAULT 0,
  `annee_universitaire` varchar(10) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `fk_res_matiere` (`matiere_id`),
  KEY `idx_resultats_stu` (`student_id`),
  CONSTRAINT `fk_res_matiere` FOREIGN KEY (`matiere_id`) REFERENCES `matieres` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_res_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------
-- Table: student_groupe
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `student_groupe` (
  `student_id` char(36) NOT NULL,
  `groupe_id` char(36) NOT NULL,
  `assigned_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `assigned_by` char(36) DEFAULT NULL,
  PRIMARY KEY (`student_id`, `groupe_id`),
  KEY `fk_sg_groupe` (`groupe_id`),
  KEY `fk_sg_user` (`assigned_by`),
  CONSTRAINT `fk_sg_groupe` FOREIGN KEY (`groupe_id`) REFERENCES `groupes` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sg_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_sg_user` FOREIGN KEY (`assigned_by`) REFERENCES `users` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
