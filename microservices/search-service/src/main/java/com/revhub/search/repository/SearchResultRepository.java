package com.revhub.search.repository;

import com.revhub.search.entity.SearchResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SearchResultRepository extends JpaRepository<SearchResult, Long> {
    
    List<SearchResult> findByQueryContainingIgnoreCase(String query);
    
    List<SearchResult> findByResultType(String resultType);
    
    List<SearchResult> findByQueryContainingIgnoreCaseAndResultType(String query, String resultType);
}