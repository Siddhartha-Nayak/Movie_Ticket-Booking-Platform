package com.cinevault.backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class CineVaultApplication {

    public static void main(String[] args) {
        SpringApplication.run(CineVaultApplication.class, args);
    }
}
