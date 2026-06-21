import React, { useEffect, useRef, useState } from 'react';

const SafeResponsiveChart = ({ children, className = '', fallback = null }) => {
    const containerRef = useRef(null);
    const [isReady, setIsReady] = useState(false);

    useEffect(() => {
        const node = containerRef.current;
        if (!node) return undefined;

        const updateReadyState = () => {
            const rect = node.getBoundingClientRect();
            setIsReady(rect.width > 0 && rect.height > 0);
        };

        updateReadyState();

        if (typeof ResizeObserver === 'undefined') {
            const frameId = requestAnimationFrame(updateReadyState);
            return () => cancelAnimationFrame(frameId);
        }

        const observer = new ResizeObserver(() => updateReadyState());
        observer.observe(node);

        return () => observer.disconnect();
    }, []);

    return (
        <div ref={containerRef} className={className}>
            {isReady ? children : fallback}
        </div>
    );
};

export default SafeResponsiveChart;
