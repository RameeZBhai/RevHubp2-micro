package com.revhub.search.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "search_results")
public class SearchResult {
    
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    
    private String query;
    private String resultType;
    private String resultId;
    private String title;
    private String description;
    
    // Constructors
    public SearchResult() {}
    
    public SearchResult(String query, String resultType, String resultId, String title, String description) {
        this.query = query;
        this.resultType = resultType;
        this.resultId = resultId;
        this.title = title;
        this.description = description;
    }
    
    // Getters and Setters
    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    
    public String getQuery() { return query; }
    public void setQuery(String query) { this.query = query; }
    
    public String getResultType() { return resultType; }
    public void setResultType(String resultType) { this.resultType = resultType; }
    
    public String getResultId() { return resultId; }
    public void setResultId(String resultId) { this.resultId = resultId; }
    
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
}