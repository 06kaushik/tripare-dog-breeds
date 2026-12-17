SELECT a.display_frame_token AS token,
       a.jank_type AS reason,
       a.present_type AS status,
       (sf.ts + sf.dur - (SELECT start_ts FROM trace_bounds)) / 1e9 AS seconds
FROM actual_frame_timeline_slice a
JOIN process p ON p.upid = a.upid
JOIN actual_frame_timeline_slice sf
  ON a.display_frame_token = sf.display_frame_token AND sf.layer_name IS NULL
WHERE p.name = 'com.pawatlas' AND sf.dur > 0
ORDER BY seconds;
