CREATE TABLE `system_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`level` enum('info','warn','error','debug','sip','rtp','rec') NOT NULL DEFAULT 'info',
	`category` varchar(32) NOT NULL DEFAULT 'SYSTEM',
	`message` text NOT NULL,
	`source` varchar(64),
	`callId` varchar(128),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `system_logs_id` PRIMARY KEY(`id`)
);
