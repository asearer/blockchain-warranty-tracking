import React from 'react';
import { useParams } from 'react-router-dom';

const ViewWarranty = () => {
    const { id } = useParams();
    return (
        <div className="container mx-auto px-4 py-8">
            <h1 className="text-2xl font-bold mb-4">View Warranty {id}</h1>
            <p>Component under construction.</p>
        </div>
    );
};

export default ViewWarranty;
