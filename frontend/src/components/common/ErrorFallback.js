import React from 'react';

const ErrorFallback = ({ error }) => (
    <div role="alert" className="p-4 bg-red-100 border border-red-400 text-red-700">
        <p>Something went wrong:</p>
        <pre>{error.message}</pre>
    </div>
);

export default ErrorFallback;
