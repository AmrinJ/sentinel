
function LoadingSpinner() {
  return (
    <div className="loading-container" role="status" aria-live="polite">
      <div className="loading-spinner" aria-hidden="true"></div>
      <p>Loading security alerts...</p>
    </div>
  );
}

export default LoadingSpinner;
