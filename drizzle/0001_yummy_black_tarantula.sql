CREATE TABLE `alerts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`level` enum('critical','warning','info','resolved') NOT NULL DEFAULT 'info',
	`category` enum('registration','recording','disk','network','system','security') NOT NULL DEFAULT 'system',
	`title` varchar(256) NOT NULL,
	`message` text,
	`source` varchar(128),
	`acknowledged` boolean NOT NULL DEFAULT false,
	`acknowledgedAt` timestamp,
	`resolvedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `alerts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `call_records` (
	`id` int AUTO_INCREMENT NOT NULL,
	`callId` varchar(256) NOT NULL,
	`caller` varchar(64) NOT NULL,
	`callee` varchar(64) NOT NULL,
	`direction` enum('inbound','outbound','internal') NOT NULL DEFAULT 'internal',
	`status` enum('ringing','active','completed','failed','busy','no_answer') NOT NULL DEFAULT 'ringing',
	`startedAt` timestamp NOT NULL DEFAULT (now()),
	`answeredAt` timestamp,
	`endedAt` timestamp,
	`durationSec` int,
	`codec` varchar(32),
	`hasRecording` boolean DEFAULT false,
	`recordingId` int,
	`natTraversal` boolean DEFAULT false,
	`packetLoss` float,
	`jitterMs` float,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `call_records_id` PRIMARY KEY(`id`),
	CONSTRAINT `call_records_callId_unique` UNIQUE(`callId`)
);
--> statement-breakpoint
CREATE TABLE `h323_endpoints` (
	`id` int AUTO_INCREMENT NOT NULL,
	`alias` varchar(128) NOT NULL,
	`aliasType` enum('e164','h323id','email','url') NOT NULL DEFAULT 'e164',
	`ipAddress` varchar(64),
	`port` int DEFAULT 1720,
	`gatekeeperId` varchar(64),
	`status` enum('online','offline','error') NOT NULL DEFAULT 'offline',
	`bandwidth` int DEFAULT 1024,
	`sipLinked` varchar(32),
	`notes` text,
	`enabled` boolean NOT NULL DEFAULT true,
	`registeredAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `h323_endpoints_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `recordings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`callId` varchar(256),
	`filename` varchar(512) NOT NULL,
	`extension` varchar(32),
	`codec` varchar(32) DEFAULT 'H264',
	`fileSizeBytes` bigint,
	`durationSec` int,
	`storageUrl` text,
	`storagePath` varchar(1024),
	`status` enum('recording','completed','failed','deleted') NOT NULL DEFAULT 'recording',
	`startedAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `recordings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `server_config` (
	`id` int AUTO_INCREMENT NOT NULL,
	`key` varchar(128) NOT NULL,
	`value` text,
	`description` varchar(512),
	`category` varchar(64) DEFAULT 'general',
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `server_config_id` PRIMARY KEY(`id`),
	CONSTRAINT `server_config_key_unique` UNIQUE(`key`)
);
--> statement-breakpoint
CREATE TABLE `sip_accounts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`extension` varchar(32) NOT NULL,
	`displayName` varchar(128),
	`password` varchar(128) NOT NULL,
	`domain` varchar(256) NOT NULL DEFAULT 'localhost',
	`type` enum('endpoint','recording','gateway','webrtc') NOT NULL DEFAULT 'endpoint',
	`transport` enum('UDP','TCP','TLS','WS','WSS') NOT NULL DEFAULT 'UDP',
	`codec` varchar(64) DEFAULT 'PCMU,PCMA,G722,H264',
	`maxCalls` int DEFAULT 5,
	`natSupport` boolean DEFAULT true,
	`enabled` boolean NOT NULL DEFAULT true,
	`h323Linked` varchar(64),
	`notes` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `sip_accounts_id` PRIMARY KEY(`id`),
	CONSTRAINT `sip_accounts_extension_unique` UNIQUE(`extension`)
);
--> statement-breakpoint
CREATE TABLE `sip_registrations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`extension` varchar(32) NOT NULL,
	`contactUri` varchar(512),
	`userAgent` varchar(256),
	`sourceIp` varchar(64),
	`sourcePort` int,
	`transport` varchar(8),
	`expires` int DEFAULT 3600,
	`status` enum('online','offline','expired') NOT NULL DEFAULT 'offline',
	`registeredAt` timestamp NOT NULL DEFAULT (now()),
	`expiresAt` timestamp,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `sip_registrations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `system_metrics` (
	`id` int AUTO_INCREMENT NOT NULL,
	`cpuPercent` float,
	`memoryPercent` float,
	`diskPercent` float,
	`activeCalls` int DEFAULT 0,
	`registeredEndpoints` int DEFAULT 0,
	`activeRecordings` int DEFAULT 0,
	`bandwidthInKbps` float,
	`bandwidthOutKbps` float,
	`packetLoss` float,
	`recordedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `system_metrics_id` PRIMARY KEY(`id`)
);
