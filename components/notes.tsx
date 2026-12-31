export function Notes() {
    return (
        <div className="text-left">
            <ul className={`text-sm space-y-1 text-gray-600 dark:text-gray-400`}>
                <li>A playground for OpenQASM in the browser.</li>
                <li>Bit strings are displayed in declaration order (MSB-first).</li>
                <li>
                    Add the query parameter{' '}
                    <code className="px-1 py-0.5 rounded bg-gray-100 dark:bg-gray-800 font-mono text-xs text-gray-800 dark:text-gray-200">
                        ?highlight=true
                    </code>{' '}
                    to the URL to enable syntax highlighting.
                </li>
            </ul>
        </div>
    )
}
